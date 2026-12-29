import { Ban, Check, Clock, Minus } from 'lucide-react'
import { type FormEvent, type ReactNode, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { rejectDo, rejectWhy } from '@/components/finding-text'
import { usePeople } from '@/components/people'
import { ReasonPicker, reasonText, useReason } from '@/components/ReasonPicker'
import { StateBadge } from '@/components/state-badge'
import { Alert, Badge, Button, Field, LinkButton, Option, Plate, Select, Simulated } from '@/components/ui'
import type { Site } from '@/data/types'
import { cn } from '@/lib/cn'
import { day, hour, longDate, money, number, parseNumber, requestName, word } from '@/lib/format'
import { go, href } from '@/lib/router'
import { findDemoCases } from '@/rules/demo-cases'
import { admitsException, canPay, stageOf } from '@/rules/exception'
import { drivers, lastOdometer, type NewRequest, type RequestForm, stationsFor } from '@/rules/new-request'
import { actionOf, numericRule, policiesOn } from '@/rules/policies'
import { priceOn } from '@/rules/prices'

export function Driver({ driverId, requestId }: { driverId: string; requestId?: string }) {
  const { model } = useApp()
  const [filled, setFilled] = useState<{ form: RequestForm; n: number } | null>(null)
  const people = useMemo(() => drivers(model), [model])
  const driver = people.find((d) => d.id === driverId)
  const { t } = useTranslation()

  if (!driver) {
    return (
      <Phone name="">
        <div className="grid flex-1 content-start gap-4 px-4 py-5">
          <p>{t('driver.gone')}</p>
          <Button size="phone" onClick={() => go('')}>
            {t('app.changeRole')}
          </Button>
        </div>
      </Phone>
    )
  }

  const fill = (form: RequestForm) => {
    setFilled((f) => ({ form, n: (f?.n ?? 0) + 1 }))
    go(`conductor/${encodeURIComponent(form.driverId)}`)
  }
  const mine = filled?.form.driverId === driverId ? filled : null
  return (
    <Phone name={driver.name} aside={<Guide driverId={driverId} onPick={fill} />}>
      {requestId ? (
        <Answer
          driverId={driverId}
          requestId={requestId}
          onFix={fill}
          onAgain={() => {
            setFilled(null)
            go(`conductor/${encodeURIComponent(driverId)}`)
          }}
        />
      ) : (
        <Form key={`${driverId}-${mine?.n ?? 0}`} driver={driver} start={mine?.form} />
      )}
    </Phone>
  )
}

/** On a computer it looks like a phone. On a phone it takes the whole screen. */
const Phone = ({ name, aside, children }: { name: string; aside?: ReactNode; children: ReactNode }) => {
  const { t } = useTranslation()
  return (
    <main className="mx-auto grid justify-center gap-7 pb-12 md:grid-cols-[390px_minmax(0,320px)] md:gap-12 md:px-6 md:pt-8 md:pb-18">
      <div className="flex min-h-[calc(100dvh-144px)] w-full min-w-0 flex-col overflow-clip border-border-strong bg-card md:min-h-[720px] md:rounded-[32px] md:border md:shadow-card">
        <header className="flex items-baseline gap-2 bg-muted px-4 py-2.5 md:grid md:gap-0 md:bg-sidebar md:px-5 md:py-4 md:text-white">
          <p className="text-xs text-subtle-foreground md:text-white/75">{t('entry.driver')}</p>
          <b className="block truncate font-semibold">{name}</b>
        </header>
        {children}
      </div>
      {aside}
    </main>
  )
}

function Guide({ driverId, onPick }: { driverId: string; onPick: (form: RequestForm) => void }) {
  const { t } = useTranslation()
  // The examples are looked for with the rules of the files, so they don't vanish when the Admin changes one.
  const { model: now, original: model } = useApp()
  const people = usePeople()
  // A case can take the app to a driver who is not offered. The list then goes back to the first one who is.
  const mainId = people.some((p) => p.id === driverId) ? driverId : people[0]?.id
  const cases = useMemo(() => findDemoCases(model, mainId), [model, mainId])
  const own = cases.filter((c) => c.form.driverId === mainId)
  const others = cases.filter((c) => c.form.driverId !== mainId)
  const usual = own.find((c) => c.code === 'approved')
  const perDay =
    usual &&
    numericRule(now.data.policies, now.look.cards.get(usual.form.cardId)?.fleetId ?? '', 'max_fillups_per_day', now.closing.slice(0, 10))
  const list = (some: typeof cases) => (
    <ul>
      {some.map((c) => (
        <li key={c.code} className="border-t py-2.5">
          <LinkButton onClick={() => onPick(c.form)}>{t(`driver.case.${c.code}`)}</LinkButton>
          <span className="block text-subtle-foreground">
            {c.driverName} · {t('units.liters', { n: number(c.form.liters) })}
          </span>
        </li>
      ))}
    </ul>
  )
  return (
    <aside className="grid content-start gap-4 px-4 md:px-0">
      {cases.length > 0 && (
        <>
          <div>
            <h2>{t('driver.guideTitle')}</h2>
            <p className="text-subtle-foreground">{t('driver.guideText')}</p>
          </div>
          {list(own)}
          {perDay?.action === 'reject' && (
            <p className="text-[13px] text-subtle-foreground">{t('driver.guideRepeat', { n: number(perDay.value + 1) })}</p>
          )}
          {others.length > 0 && (
            <div className="grid gap-2">
              <h3 className="font-semibold">{t('driver.guideOthers')}</h3>
              <p className="text-[13px] text-subtle-foreground">{t('driver.guideOthersText')}</p>
              {list(others)}
            </div>
          )}
        </>
      )}
      <p className="text-subtle-foreground">{t('driver.guideLimit')}</p>
      <p className="text-subtle-foreground">
        {t('driver.guideDate', { date: longDate(model.closing), time: hour(model.closing) })}
      </p>
    </aside>
  )
}

/** What was typed as a number. If the language changes, it's written again so that it still means the same. */
function useTyped<T extends string | null>(start: T, decimals = 0) {
  const { i18n } = useTranslation()
  const [typed, setTyped] = useState<{ text: string | null; language: string }>({ text: start, language: i18n.language })
  const { text, language } = typed
  const value = text != null && language !== i18n.language ? parseNumber(text, language) : null
  const shown = value == null ? text : number(value, 2, decimals)
  return [shown as T, (next: T) => setTyped({ text: next, language: i18n.language })] as const
}

function Form({ driver, start }: { driver: ReturnType<typeof drivers>[number]; start?: RequestForm }) {
  const { t } = useTranslation()
  const { model, work, send } = useApp()
  const today = model.closing.slice(0, 10)
  const startAt = driver.options.findIndex((o) => o.cardId === start?.cardId && o.vehicleId === start?.vehicleId)
  const [chosen, setChosen] = useState(Math.max(startAt, 0))
  const [siteId, setSiteId] = useState(start?.siteId ?? '')
  const [liters, setLiters] = useTyped(start ? number(start.liters) : '')
  // Null while nobody has typed it: the app works it out from the price.
  const [typedAmount, setTypedAmount] = useTyped<string | null>(start ? number(start.amount, 2, 2) : null, 2)
  const [odometer, setOdometer] = useTyped(start?.odometer != null ? number(start.odometer) : '')
  const [tried, setTried] = useState(false)

  const { cardId, vehicleId } = driver.options[chosen]
  const card = model.look.cards.get(cardId)!
  const vehicle = model.look.vehicles.get(vehicleId)!
  const limit = work.limits[cardId] ?? card.limit
  const { near, rest } = useMemo(() => stationsFor(model, cardId, vehicle.fuel), [model, cardId, vehicle.fuel])
  const stations = [...near, ...rest]
  const site = stations.find((s) => s.id === siteId)
  const [showRest, setShowRest] = useState(false)

  const price = site && priceOn(site, vehicle.fuel, today)
  const perLiter = price?.agreed ?? price?.list ?? null
  const litersValue = parseNumber(liters)
  const worked = litersValue && perLiter ? Math.round(litersValue * perLiter * 100) / 100 : null
  const amountText = typedAmount ?? (worked == null ? '' : number(worked, 2, 2))
  const amountValue = parseNumber(amountText)
  const odometerValue = parseNumber(odometer)
  const last = lastOdometer(model, vehicleId, work.requests)

  const blocked = new Set(
    policiesOn(model.data.policies, card.fleetId, 'blocked_site', today)
      .filter((p) => actionOf(p) === 'reject')
      .map((p) => p.value),
  )
  const numberError = (value: number | null) => (tried && !value ? t('driver.needNumber') : undefined)

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!site || !litersValue || !amountValue || !odometerValue) {
      setTried(true)
      const form = e.currentTarget
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid=true]')?.focus())
      return
    }
    const request = send({
      cardId,
      vehicleId,
      driverId: driver.id,
      siteId: site.id,
      liters: litersValue,
      amount: amountValue,
      odometer: odometerValue,
      fuel: vehicle.fuel,
    })
    go(`conductor/${encodeURIComponent(driver.id)}/${request.id}`)
  }

  const option = (s: Site) => {
    const p = priceOn(s, vehicle.fuel, today)
    const now = p?.agreed ?? p?.list
    return (
      <Option
        key={s.id}
        name="station"
        value={s.id}
        checked={s.id === siteId}
        aria-invalid={(tried && !site) || undefined}
        onChange={() => {
          setSiteId(s.id)
          setTypedAmount(null)
        }}
      >
        <b className="block font-semibold">{s.name}</b>
        <span className="block text-[13px] text-subtle-foreground tabular-nums">
          {now == null
            ? t('driver.noPrice')
            : `${t('units.perLiter', { price: money(now) })} · ${word('fuel', vehicle.fuel)}`}
        </span>
        <span className="mt-1.5 block">
          {blocked.has(s.id) ? (
            <Badge tone="destructive" icon={Ban}>{t('driver.blocked')}</Badge>
          ) : p?.agreed != null ? (
            <Badge tone="success" icon={Check}>
              {p.agreedUntil ? t('driver.agreed', { date: day(p.agreedUntil) }) : t('driver.agreedOpen')}
            </Badge>
          ) : p?.expiredOn ? (
            <Badge tone="neutral" icon={Clock}>{t('driver.expired', { date: day(p.expiredOn) })}</Badge>
          ) : (
            <Badge tone="neutral" icon={Minus}>{t('driver.notAgreed')}</Badge>
          )}
        </span>
      </Option>
    )
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-1 flex-col">
      <div className="grid flex-1 content-start gap-5 px-4 py-5">
        <div>
          <h1 tabIndex={-1}>{t('driver.title')}</h1>
          <p className="text-subtle-foreground">{t('driver.intro')}</p>
        </div>
        <MyRequests driverId={driver.id} />

        {driver.options.length > 1 && (
          <Select
            id="option"
            label={t('driver.vehicle')}
            className="[&_select]:h-12 [&_select]:text-base"
            value={chosen}
            onChange={(e) => {
              setChosen(Number(e.target.value))
              setSiteId('')
              setTypedAmount(null)
            }}
          >
            {driver.options.map((o, i) => (
              <option key={o.cardId + o.vehicleId} value={i}>
                {model.look.vehicles.get(o.vehicleId)!.plate} · {t('driver.card', { id: o.cardId })}
              </option>
            ))}
          </Select>
        )}

        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 rounded-lg bg-muted px-4 py-3.5">
          <b className="font-semibold">{vehicle.model}</b>
          <span className="justify-self-end [&>span]:bg-white">
            <Plate>{vehicle.plate}</Plate>
          </span>
          <span className="text-subtle-foreground">{t('driver.card', { id: cardId })}</span>
          <span className="justify-self-end text-subtle-foreground tabular-nums">
            {limit == null ? t('driver.noLimit') : t('driver.upTo', { amount: money(limit) })}
          </span>
        </div>

        <fieldset className="grid gap-2">
          <legend className="mb-2 text-[13px] font-semibold">{t('driver.station')}</legend>
          {near.map(option)}
          {!stations.length && <p>{t('driver.noStations')}</p>}
          {rest.length > 0 &&
            (showRest || rest.some((s) => s.id === siteId) ? (
              rest.map(option)
            ) : (
              <LinkButton className="min-h-11 justify-self-start" onClick={() => setShowRest(true)}>
                {t('driver.otherStations')}
              </LinkButton>
            ))}
          {tried && !site && <small className="text-[13px] text-destructive">{t('driver.needStation')}</small>}
        </fieldset>

        <Field
          id="liters"
          phone
          inputMode="decimal"
          autoComplete="off"
          maxLength={10}
          label={t('driver.liters')}
          help={vehicle.tankLiters == null ? undefined : t('driver.tank', { n: number(vehicle.tankLiters) })}
          error={numberError(litersValue)}
          value={liters}
          onChange={(e) => {
            setLiters(e.target.value)
            setTypedAmount(null)
          }}
        />
        <Field
          id="amount"
          phone
          inputMode="decimal"
          autoComplete="off"
          maxLength={12}
          label={t('driver.amount')}
          help={t('driver.amountHint')}
          error={numberError(amountValue)}
          value={amountText}
          onChange={(e) => setTypedAmount(e.target.value)}
        />
        <Field
          id="odometer"
          phone
          inputMode="numeric"
          autoComplete="off"
          maxLength={11}
          label={t('driver.odometer')}
          help={last == null ? undefined : t('driver.last', { n: number(last, 0) })}
          error={numberError(odometerValue)}
          value={odometer}
          onChange={(e) => setOdometer(e.target.value)}
        />
      </div>
      <PhoneFooter>
        <Button type="submit" size="phone">
          {t('driver.send')}
          {amountValue ? ` · ${money(amountValue)}` : ''}
        </Button>
      </PhoneFooter>
    </form>
  )
}

const PhoneFooter = ({ children }: { children: ReactNode }) => (
  <footer className="sticky bottom-0 grid gap-2 border-t bg-card px-4 py-3">{children}</footer>
)

function Answer(props: {
  driverId: string
  requestId: string
  onFix: (form: RequestForm) => void
  onAgain: () => void
}) {
  const { t } = useTranslation()
  const { work } = useApp()
  const request = work.requests.find((r) => r.id === props.requestId && r.driverId === props.driverId)
  if (!request) {
    return (
      <>
        <p className="flex-1 px-4 py-5">{t('driver.gone')}</p>
        <PhoneFooter>
          <Button size="phone" onClick={props.onAgain}>{t('driver.again')}</Button>
        </PhoneFooter>
      </>
    )
  }

  return <Result key={request.id} request={request} onFix={props.onFix} onAgain={props.onAgain} />
}

const SHOWN = 3

/** The latest requests, to come back to an answer that was pending. */
function MyRequests({ driverId }: { driverId: string }) {
  const { t } = useTranslation()
  const { work } = useApp()
  const mine = work.requests.filter((r) => r.driverId === driverId).slice(-SHOWN).reverse()
  if (!mine.length) return null
  return (
    <section className="grid gap-1 rounded-lg border px-4 py-3">
      <h2 className="text-[13px] font-semibold">{t('driver.mine')}</h2>
      <ul>
        {mine.map((r) => (
          <li key={r.id}>
            <a
              href={href(`conductor/${encodeURIComponent(driverId)}/${r.id}`)}
              className="flex min-h-11 items-center justify-between gap-3 border-t"
            >
              <span className="font-semibold text-link underline underline-offset-3 tabular-nums">{money(r.amount)}</span>
              <StateBadge state={stageOf(r)} />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

const HEAD = {
  approved: { icon: Check, tone: 'bg-success-bg text-success' },
  granted: { icon: Check, tone: 'bg-success-bg text-success' },
  asked: { icon: Clock, tone: 'bg-warning-bg text-warning' },
  rejected: { icon: Ban, tone: 'bg-destructive-bg text-destructive' },
  denied: { icon: Ban, tone: 'bg-destructive-bg text-destructive' },
}

function Result({ request, onFix, onAgain }: { request: NewRequest; onFix: (form: RequestForm) => void; onAgain: () => void }) {
  const { t } = useTranslation()
  const { model, ask } = useApp()
  const [asking, setAsking] = useState(false)
  const reason = useReason()
  const stage = stageOf(request)
  const reasons = request.decision.findings.filter((f) => f.action === 'reject')
  const advice = [...new Set(reasons.map((f) => rejectDo(t, f)))]
  const site = model.look.sites.get(request.siteId)?.name ?? request.siteId
  const { cardId, vehicleId, driverId, siteId, liters, amount, odometer, fuel } = request
  const fix = () => onFix({ cardId, vehicleId, driverId, siteId, liters, amount, odometer, fuel })
  const row = (label: string, value: string) => (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </>
  )
  const { icon: Icon, tone } = HEAD[stage]
  const send = () => {
    const why = reason.read()
    if (why) ask(request.id, why)
  }
  return (
    <>
      <div className="grid flex-1 content-start gap-5 px-4 py-5">
        <div className="grid gap-3" role="status">
          <span className={cn('grid size-14 place-items-center rounded-xl', tone)}>
            <Icon className="size-7" aria-hidden />
          </span>
          <h1 tabIndex={-1} className="text-[28px]/[34px] font-bold">
            {t(`driver.${stage}`)}
          </h1>
          <p className="text-base">{t(`driver.${stage}Text`, { amount: money(amount), site })}</p>
          {stage === 'granted' && <p>{t('driver.grantedOnce', { date: day(request.at) })}</p>}
        </div>
        {request.answer && (
          <Alert tone={request.answer.granted ? 'success' : 'info'} title={t('driver.managerSaid')}>
            <p>{reasonText(t, request.answer.reason)}</p>
          </Alert>
        )}
        {request.asked && !request.answer && (
          <Alert tone="info" title={t('driver.youAsked')}>
            <p>{reasonText(t, request.asked.reason)}</p>
          </Alert>
        )}
        {asking && stage === 'rejected' ? (
          <section className="grid gap-3">
            <h2>{t('driver.askTitle')}</h2>
            <ReasonPicker id="ask-why" phone options={['longer-trip', 'only-station', 'route']} reason={reason} />
          </section>
        ) : (
          reasons.length > 0 &&
          stage !== 'granted' && (
            <>
              <Alert tone="destructive" title={t('driver.why', { count: reasons.length })}>
                {reasons.map((f) => (
                  <p key={f.code}>{rejectWhy(t, f)}</p>
                ))}
              </Alert>
              {stage !== 'asked' && (
                <Alert tone="info" title={t('driver.what')}>
                  {advice.map((a) => (
                    <p key={a}>{a}</p>
                  ))}
                </Alert>
              )}
            </>
          )
        )}
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 tabular-nums">
          {row(t('driver.request'), requestName(request.id))}
          {row(t('driver.station'), site)}
          {row(t('driver.liters'), number(liters))}
          {row(t('purchases.amount'), money(amount))}
        </dl>
        {canPay(request) && <Simulated>{t('driver.simulated')}</Simulated>}
        {stage === 'asked' && <Simulated>{t('driver.askedDemo')}</Simulated>}
      </div>
      <PhoneFooter>
        {stage !== 'rejected' ? (
          <Button size="phone" onClick={onAgain}>{t('driver.again')}</Button>
        ) : asking ? (
          <>
            <Button size="phone" onClick={send}>{t('driver.askSend')}</Button>
            <Button size="phone" variant="secondary" onClick={() => setAsking(false)}>{t('app.cancel')}</Button>
          </>
        ) : admitsException(request.decision) ? (
          <>
            <Button size="phone" onClick={() => setAsking(true)}>{t('driver.ask')}</Button>
            <Button size="phone" variant="secondary" onClick={fix}>{t('driver.fix')}</Button>
          </>
        ) : (
          <Button size="phone" onClick={fix}>{t('driver.fix')}</Button>
        )}
      </PhoneFooter>
    </>
  )
}
