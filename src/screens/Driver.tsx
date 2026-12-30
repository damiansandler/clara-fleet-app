import { Ban, Check, CircleCheck, CircleX, Clock, Info, type LucideIcon, Wifi, WifiOff } from 'lucide-react'
import { type FormEvent, type ReactNode, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { rejectDo, rejectWhy } from '@/components/finding-text'
import { ReasonPicker, reasonText, useReason } from '@/components/ReasonPicker'
import { StateBadge } from '@/components/state-badge'
import { StationPicker } from '@/components/StationPicker'
import { type Channel, Talk } from '@/components/Talk'
import { TestCases } from '@/components/TestCases'
import { TopBar } from '@/components/TopBar'
import { Alert, Badge, Button, Field, LinkButton, linkStyle, Plate, Select, Simulated, type Tone, TONES } from '@/components/ui'
import { cn } from '@/lib/cn'
import { capital, day, dayHour, hour, list, money, number, parseNumber, requestName, word } from '@/lib/format'
import { go, href } from '@/lib/router'
import { findDemoCases } from '@/rules/demo-cases'
import { admitsException, canPay, type Stage, stageOf } from '@/rules/exception'
import { fuelsFor } from '@/rules/fuels'
import { drivers, lastOdometer, type NewRequest, type RequestForm, stationsFor, usualStation } from '@/rules/new-request'
import type { Waiting } from '@/rules/outbox'
import { type Check as PhoneCheck, phoneChecks, stops } from '@/rules/phone-check'
import { priceOn } from '@/rules/prices'
import { type Heard, heardFuel, understand } from '@/rules/understand'

const PLACE = 'clara-fleet-driver'
/** Where the driver was, to come back to it from Admin. It lasts as long as the tab. */
const place = {
  read: () => {
    try {
      return (sessionStorage.getItem(PLACE) ?? '').split('/').filter(Boolean)
    } catch {
      return []
    }
  },
  save: (parts: string[]) => {
    try {
      sessionStorage.setItem(PLACE, parts.join('/'))
    } catch {
      // Without storage it goes back to the first case.
    }
  },
}

/** A request made without signal is still found by the name it had while it waited. */
const named = (r: NewRequest, id: string) => r.id === id || r.offline?.id === id

const casePath = (code: string) => `caso/${code}`

type Start = Omit<RequestForm, 'amount' | 'liters'> & { amount?: number; liters: number | null }
/** What the driver wrote or said, and what the app understood */
interface Told {
  text: string
  channel: Channel
  heard: Heard
  /** The one the request was left with, and if the vehicle takes more than one */
  fuel: string
  choice: boolean
}

/**
 * `parts` is what follows the role in the address: `caso/<case>` or `<driver>`, and the request being looked at, if any.
 * With nothing, it goes back to where the driver was or to the first case.
 */
export function Driver({ parts }: { parts: string[] }) {
  const { t } = useTranslation()
  const { model, original, work, send, sendCase, forgetRequests, setSignal } = useApp()
  // The examples are looked for with the rules of the files, so they don't vanish when the Admin changes one.
  const cases = useMemo(() => findDemoCases(original), [original])
  const people = useMemo(() => drivers(model), [model])
  /** A request being corrected or tried again. The one before stays until the new one is sent. */
  const [fixing, setFixing] = useState<{ where: string; form: Start; told?: Told; dropped?: boolean; n: number } | null>(null)

  const exists = ([first, second, third]: string[]) => {
    const id = first === 'caso' ? third : second
    return (first === 'caso' ? cases.some((c) => c.code === second) : people.some((p) => p.id === first)) &&
      (!id || work.requests.some((r) => named(r, id)) || work.outbox.some((w) => w.id === id))
  }
  const start = cases.length ? ['caso', cases[0].code] : people.length ? [people[0].id] : []
  const last = parts.length ? parts : place.read()
  const here = parts.length || exists(last) ? last : start
  const path = here.join('/')
  useEffect(() => {
    if (parts.length) place.save(parts)
  }, [path])

  const test = here[0] === 'caso' ? cases.find((c) => c.code === here[1]) : undefined
  const shown = here[0] === 'caso' ? here[2] : here[1]
  const inCase = test && work.requests.find((r) => r.test === test.code && !r.setup)
  const fix = fixing?.where === path ? fixing : null
  const request = shown ? work.requests.find((r) => named(r, shown)) : fix ? undefined : inCase
  /** Made without signal, and not sent yet */
  const waiting = fix ? undefined : work.outbox.find((w) => (shown ? w.id === shown : test && w.test === test.code))
  const driver = people.find((d) => d.id === (test ? (shown ? (waiting?.form ?? request)?.driverId : test.form.driverId) : here[0]))

  const open = (to: string) => {
    setFixing(null)
    go(`conductor/${to}`)
  }
  const refill = (where: string[], form: Start, more: { told?: Told; dropped?: boolean } = {}) => {
    setFixing((f) => ({ where: where.join('/'), form, ...more, n: (f?.n ?? 0) + 1 }))
    go(`conductor/${where.map(encodeURIComponent).join('/')}`)
  }
  /** Its case turns the signal off, and leaving it turns it on again: the others are shown with signal. */
  const offline = test?.code === 'no-signal'
  useEffect(() => {
    if (offline && !inCase && !work.noSignal) setSignal(false)
  }, [offline])
  const leave = () => offline && work.noSignal && setSignal(true)
  const retry = (code: string) => {
    if (code === 'no-signal') setSignal(false)
    refill(['caso', code], { ...cases.find((c) => c.code === code)!.form, amount: undefined })
  }
  const again = () =>
    test && !shown ? retry(test.code) : open(test ? casePath(test.code) : driver ? encodeURIComponent(driver.id) : start.join('/'))
  /** The next case nobody tried, after this one and then from the top */
  const at = cases.findIndex((c) => c.code === test?.code)
  const next = [...cases.slice(at + 1), ...cases.slice(0, Math.max(at, 0))].find(
    (c) => !work.requests.some((r) => r.test === c.code && !r.setup),
  )

  const aside = (
    <TestCases
      cases={cases}
      people={people}
      current={test?.code}
      retrying={Boolean(fix && inCase)}
      driverId={test ? undefined : here[0]}
      onCase={(code) => {
        if (code !== test?.code) leave()
        open(casePath(code))
      }}
      onAgain={retry}
      onDriver={(id) => {
        leave()
        open(encodeURIComponent(id))
      }}
      onRestart={() => {
        forgetRequests()
        open(start.join('/'))
      }}
    />
  )

  if (!driver || (shown && !request && !waiting)) {
    return (
      <Phone name={driver?.name ?? ''} aside={aside}>
        <p className="flex-1 px-4 py-5">{t('driver.gone')}</p>
        <PhoneFooter>
          <Button size="phone" onClick={again}>{t('driver.again')}</Button>
        </PhoneFooter>
      </Phone>
    )
  }

  const note = test && test.earlier.length > 0 && (
    <Simulated>
      {t('driver.setup', {
        count: test.earlier.length,
        n: number(test.earlier.length),
        times: list(test.earlier.map((e) => hour(e.at))),
      })}
    </Simulated>
  )
  return (
    <Phone name={driver.name} aside={aside}>
      {waiting ? (
        <Pending key={waiting.id} waiting={waiting} onAgain={(dropped) => refill(test ? ['caso', test.code] : [driver.id], waiting.form, { dropped })} onSignal={() => setSignal(true)} />
      ) : request ? (
        <Result
          key={request.id}
          request={request}
          note={note}
          again={t(test && !shown ? 'driver.tryAgain' : 'driver.again')}
          onAgain={again}
          onNext={test && !shown && next ? () => open(casePath(next.code)) : undefined}
          onFix={(form) => refill(test ? ['caso', test.code] : [driver.id], form)}
        />
      ) : (
        <Form
          key={`${path}-${fix?.n ?? 0}`}
          driver={driver}
          start={fix?.form ?? (test && { ...test.form, amount: undefined })}
          told={fix?.told}
          onTold={(form, told) => refill(test ? ['caso', test.code] : [driver.id], form, { told })}
          note={
            <>
              {fix?.dropped && (
                <Alert tone="info" title={t('signal.dropped')}>
                  <p>{t('signal.droppedText')}</p>
                </Alert>
              )}
              {fix && inCase && <p className="text-subtle-foreground">{t('driver.replaces', { id: requestName(inCase.id) })}</p>}
              {note}
            </>
          }
          onSend={(form) => {
            if (test) {
              sendCase(test, form)
              setFixing(null)
            } else open(`${encodeURIComponent(driver.id)}/${send(form)}`)
          }}
        />
      )}
    </Phone>
  )
}

/** On a computer it looks like a phone. On a phone it takes the whole screen, with the cases above. */
const Phone = ({ name, aside, children }: { name: string; aside: ReactNode; children: ReactNode }) => {
  const { t } = useTranslation()
  return (
    <>
      <TopBar role="driver" name={name} />
      <main className="mx-auto grid justify-center pb-12 max-md:grid-cols-[minmax(0,1fr)] md:grid-cols-[390px_minmax(0,380px)] md:gap-12 md:px-6 md:pt-8 md:pb-18">
        <div className="flex min-h-[calc(100dvh-144px)] w-full min-w-0 flex-col overflow-clip border-border-strong bg-card md:min-h-[720px] md:self-start md:rounded-[32px] md:border md:shadow-card">
          <header className="flex items-center justify-between gap-3 bg-muted px-4 py-1.5 md:bg-sidebar md:px-5 md:py-3 md:text-white">
            <div className="flex min-w-0 items-baseline gap-2 md:grid md:gap-0">
              <p className="text-xs text-subtle-foreground md:text-white/75">{t('entry.driver')}</p>
              <b className="block truncate font-semibold">{name}</b>
            </div>
            <SignalSwitch />
          </header>
          {children}
        </div>
        {aside}
      </main>
    </>
  )
}

/** The signal is only simulated: the app doesn't look at the one of the phone. */
function SignalSwitch() {
  const { t } = useTranslation()
  const { work, setSignal } = useApp()
  const Icon = work.noSignal ? WifiOff : Wifi
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!work.noSignal}
      aria-label={t('signal.switch')}
      title={t('signal.switch')}
      onClick={() => setSignal(work.noSignal)}
      className={cn(
        'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-dashed px-3 text-[13px] font-semibold',
        work.noSignal ? 'border-warning bg-warning-bg text-warning' : 'border-input md:border-white/50',
      )}
    >
      <Icon className="size-4" strokeWidth={1.75} aria-hidden />
      {t(work.noSignal ? 'signal.off' : 'signal.on')}
    </button>
  )
}

/** The answer of any request: its icon in a circle, what happened and what follows, in the middle. */
const Answer = ({ icon: Icon, tone, title, children }: { icon: LucideIcon; tone: Tone; title: string; children: ReactNode }) => (
  <div className="grid justify-items-center gap-3 pt-3 text-center" role="status">
    <span className={cn('grid size-20 place-items-center rounded-full', TONES[tone])}>
      <Icon className="size-9" strokeWidth={2.25} aria-hidden />
    </span>
    <h1 tabIndex={-1} className="mt-1 text-[28px]/[34px] font-bold">{title}</h1>
    {children}
  </div>
)

/** What was asked for, in a card. */
function RequestCard({ title, rows }: { title: string; rows: (readonly [string, ReactNode] | false)[] }) {
  return (
    <section className="rounded-xl border px-4 py-3">
      <h2 className="text-[15px] font-semibold">{title}</h2>
      <dl className="mt-1 divide-y tabular-nums">
        {rows.filter((r) => !!r).map(([name, value]) => (
          <div key={name} className="flex items-center justify-between gap-4 py-2.5 last:pb-0">
            <dt className="text-muted-foreground">{name}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

const BAD = { station: 1, card: 1, vehicle: 1, day: 1, other: 1 }

/** A request that hasn't left the phone. It never says it's approved: the phone only checks it with the data it had. */
function Pending({ waiting, onAgain, onSignal }: { waiting: Waiting; onAgain: (dropped?: boolean) => void; onSignal: () => void }) {
  const { t } = useTranslation()
  const { model, setPaidWaiting, discardWaiting } = useApp()
  const { form, paid, phone } = waiting
  const found = stops(phone?.found ?? [])
  const checks = phoneChecks(model, form, phone?.found ?? [], phone?.limits ?? {})
  useEffect(() => {
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true })
  }, [paid])
  const drop = (dropped?: boolean) => {
    onAgain(dropped)
    discardWaiting(waiting.id)
  }
  const good = ({ id, max }: PhoneCheck) =>
    id === 'fuel' ? capital(word('fuel', form.fuel)) : t(`signal.good.${id}`, { amount: money(max ?? 0), n: number(max ?? 0) })
  const bad = ({ id }: PhoneCheck) => (id in BAD ? t(`signal.bad.${id}`) : t('signal.failed'))
  const waits = <Badge tone="warning" icon={Clock}>{t('signal.pending')}</Badge>
  return (
    <>
      <div className="grid flex-1 content-start gap-5 px-4 py-5">
        {paid ? (
          <Answer icon={Check} tone="info" title={t('signal.paidTitle')}>
            <p className="text-base">{t('signal.paidText')}</p>
            {waits}
          </Answer>
        ) : found.length ? (
          <Answer icon={Ban} tone="destructive" title={t('signal.cannot')}>
            <p className="text-base">{t('signal.canText')}</p>
            {waits}
          </Answer>
        ) : (
          <Answer icon={Info} tone="info" title={t('signal.can')}>
            <p className="text-base">{t('signal.canText')}</p>
            {waits}
          </Answer>
        )}
        {!paid && found.length > 0 && (
          <Alert tone="destructive" title={t('driver.why', { count: found.length })}>
            {found.map((f) => <p key={f.code}>{rejectWhy(t, f)}</p>)}
            {admitsException({ outcome: 'rejected', findings: found }) && <p>{t('signal.askLater')}</p>}
          </Alert>
        )}
        {!paid && !found.length && (
          <Alert tone="warning" title={t('signal.notSure')}>
            <p>{t('signal.notSureText')}</p>
          </Alert>
        )}
        {!paid && (
          <RequestCard
            title={t('signal.checked')}
            rows={checks.map((c) => [
              t(`signal.check.${c.id}`),
              <span className={cn('flex items-center justify-end gap-2', c.problem && 'font-semibold text-destructive')}>
                {c.problem ? bad(c) : good(c)}
                {c.problem
                  ? <CircleX className="size-[18px] shrink-0" aria-hidden />
                  : <CircleCheck className="size-[18px] shrink-0 text-success" aria-hidden />}
              </span>,
            ])}
          />
        )}
        <RequestCard
          title={t('driver.details')}
          rows={[
            [t('signal.made'), dayHour(waiting.at)],
            [t('driver.station'), model.look.sites.get(form.siteId)?.name ?? form.siteId],
            [t('driver.liters'), [number(form.liters), form.fuel && word('fuel', form.fuel)].filter(Boolean).join(' · ')],
            [t('purchases.amount'), money(form.amount)],
          ]}
        />
        {paid && <LinkButton className="justify-self-center" onClick={() => setPaidWaiting(waiting.id, false)}>{t('signal.notPaid')}</LinkButton>}
        {!paid && found.length > 0 && <LinkButton className="justify-self-center" onClick={() => setPaidWaiting(waiting.id, true)}>{t('signal.payAnyway')}</LinkButton>}
        {!paid && (
          <Simulated>
            {t('signal.demo')}{' '}
            <LinkButton className="py-0 text-[13px]" onClick={onSignal}>{t('signal.back')}</LinkButton>
          </Simulated>
        )}
      </div>
      <PhoneFooter>
        {paid ? (
          <Button size="phone" onClick={onSignal}>{t('signal.back')}</Button>
        ) : found.length ? (
          <Button size="phone" onClick={() => drop()}>{t('driver.fix')}</Button>
        ) : (
          <>
            <Button size="phone" onClick={() => setPaidWaiting(waiting.id, true)}>{t('signal.pay')}</Button>
            <Button size="phone" variant="secondary" onClick={() => drop(true)}>{t('signal.didNot')}</Button>
          </>
        )}
      </PhoneFooter>
    </>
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

function Form({ driver, start, told, note, onTold, onSend }: {
  driver: ReturnType<typeof drivers>[number]
  start?: Start
  told?: Told
  note: ReactNode
  onTold: (form: Start, told: Told) => void
  onSend: (form: RequestForm) => void
}) {
  const { t } = useTranslation()
  const { model, work } = useApp()
  const today = model.closing.slice(0, 10)
  const startAt = driver.options.findIndex((o) => o.cardId === start?.cardId && o.vehicleId === start?.vehicleId)
  const [chosen, setChosen] = useState(Math.max(startAt, 0))
  const [siteId, setSiteId] = useState(start?.siteId ?? '')
  const [pickedFuel, setPickedFuel] = useState(start?.fuel ?? '')
  const [liters, setLiters] = useTyped(start?.liters ? number(start.liters) : '')
  // Null while nobody has typed it: the app works it out from the price.
  const [typedAmount, setTypedAmount] = useTyped<string | null>(start?.amount != null ? number(start.amount, 2, 2) : null, 2)
  const [odometer, setOdometer] = useTyped(start?.odometer != null ? number(start.odometer) : '')
  const [tried, setTried] = useState(false)

  const { cardId, vehicleId } = driver.options[chosen]
  const card = model.look.cards.get(cardId)!
  const vehicle = model.look.vehicles.get(vehicleId)!
  const limit = work.limits[cardId] ?? card.limit
  // Only a flex vehicle has more than one to choose, and only what some station sells is offered.
  const fuels = fuelsFor(vehicle.fuel).filter((f, _, all) => all.length === 1 || usualStation(model, cardId, f))
  const fuel = fuels.includes(pickedFuel) ? pickedFuel : (fuels[0] ?? vehicle.fuel)
  const stations = useMemo(() => stationsFor(model, cardId, fuel), [model, cardId, fuel])
  const site =
    [...stations.near, ...stations.rest].find((s) => s.id === siteId) ?? usualStation(model, cardId, fuel)

  const price = site && priceOn(site, fuel, today)
  const perLiter = price?.agreed ?? price?.list ?? null
  const litersValue = parseNumber(liters)
  const worked = litersValue && perLiter ? Math.round(litersValue * perLiter * 100) / 100 : null
  const amountText = typedAmount ?? (worked == null ? '' : number(worked, 2, 2))
  const amountValue = parseNumber(amountText)
  const odometerValue = parseNumber(odometer)
  const last = lastOdometer(model, vehicleId, work.requests)

  const numberError = (value: number | null) => (tried && !value ? t('driver.needNumber') : undefined)

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!site || !litersValue || !amountValue || !odometerValue) {
      setTried(true)
      const form = e.currentTarget
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid=true]')?.focus())
      return
    }
    onSend({
      cardId,
      vehicleId,
      driverId: driver.id,
      siteId: site.id,
      liters: litersValue,
      amount: amountValue,
      odometer: odometerValue,
      fuel,
      ...(told && { channel: told.channel }),
    })
  }

  const tell = (text: string, channel: Channel) => {
    // The fuel goes first: each one is sold in different stations.
    const said = heardFuel(text, vehicle.fuel).fuel
    const asked = said && fuels.includes(said) ? said : fuel
    const heard = understand(text, { ...stationsFor(model, cardId, asked), uses: vehicle.fuel, tankLiters: vehicle.tankLiters, lastOdometer: last, read: parseNumber })
    onTold(
      {
        cardId, vehicleId, driverId: driver.id, fuel: asked, siteId: heard.siteId ?? '',
        liters: heard.liters, amount: heard.amount ?? undefined, odometer: heard.odometer,
      },
      { text, channel, heard, fuel: asked, choice: fuels.length > 1 },
    )
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-1 flex-col">
      <div className="grid flex-1 content-start gap-5 px-4 py-5">
        <div>
          <h1 tabIndex={-1}>{t('driver.title')}</h1>
          <p className="text-subtle-foreground">{t('driver.intro')}</p>
        </div>
        {note}
        <MyRequests driverId={driver.id} />
        {told ? (
          <Understood told={told} />
        ) : (
          site && (
            <Talk
              sample={{
                liters: start?.liters ?? Math.round((vehicle.tankLiters ?? 100) / 2),
                station: site.name,
                fuel: fuels.length > 1 ? fuel : undefined,
                odometer: start?.odometer ?? (last ?? 0) + 300,
              }}
              onText={tell}
            />
          )
        )}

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

        {fuels.length > 1 && (
          <Select
            id="fuel"
            label={t('fleet.fuel')}
            className="[&_select]:h-12 [&_select]:text-base"
            value={fuel}
            onChange={(e) => {
              setPickedFuel(e.target.value)
              setSiteId('')
              setTypedAmount(null)
            }}
          >
            {fuels.map((f) => (
              <option key={f} value={f}>{capital(word('fuel', f))}</option>
            ))}
          </Select>
        )}

        {site ? (
          <StationPicker
            key={cardId + vehicleId + fuel}
            site={site}
            stations={stations}
            cardId={cardId}
            fuel={fuel}
            onChange={(id) => {
              setSiteId(id)
              setTypedAmount(null)
            }}
          />
        ) : (
          <p>{t('driver.noStations')}</p>
        )}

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
          {t(work.noSignal ? 'signal.keep' : 'driver.send')}
          {amountValue ? ` · ${money(amountValue)}` : ''}
        </Button>
      </PhoneFooter>
    </form>
  )
}

/** What the app took from the message, and what the driver still has to complete. Nothing is sent until it's confirmed. */
function Understood({ told: { text, heard, fuel, choice } }: { told: Told }) {
  const { t } = useTranslation()
  const { model } = useApp()
  // It takes the place of the button that was pressed, further down.
  useEffect(() => {
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true })
  }, [])
  const found = [
    heard.liters && t('units.liters', { n: number(heard.liters) }),
    choice && heard.fuel === fuel && word('fuel', fuel),
    heard.siteId && model.look.sites.get(heard.siteId)?.name,
    heard.amount && money(heard.amount),
    heard.odometer && t('talk.odometer', { n: number(heard.odometer, 0) }),
  ].filter(Boolean)
  const missing = [
    !heard.liters && t('talk.missingLiters'),
    !heard.odometer && t('talk.missingOdometer'),
    heard.wrongFuel
      ? t('talk.wrongFuel', { said: word('fuel', heard.wrongFuel), fuel: word('fuel', fuel) })
      : choice && heard.fuel !== fuel && t('talk.missingFuel', { fuel: word('fuel', fuel) }),
    !heard.siteId && t(heard.unsure ? 'talk.unsureStation' : 'talk.missingStation'),
  ].filter(Boolean)
  return (
    <Alert tone={found.length ? 'info' : 'warning'} title={t(found.length ? 'talk.understood' : 'talk.nothing')}>
      <p className="text-[13px]">“{text}”</p>
      {found.length > 0 && (
        <>
          <p className="font-semibold">{found.join(' · ')}</p>
          {missing.map((m) => <p key={m as string}>{m}</p>)}
          <p>{t('talk.check')}</p>
        </>
      )}
    </Alert>
  )
}

const PhoneFooter = ({ children }: { children: ReactNode }) => (
  <footer className="sticky bottom-0 grid gap-2 border-t bg-card px-4 py-3">{children}</footer>
)

const SHOWN = 3

/** The latest requests, to come back to an answer that was pending. */
function MyRequests({ driverId }: { driverId: string }) {
  const { t } = useTranslation()
  const { work } = useApp()
  const mine = work.requests.filter((r) => r.driverId === driverId).slice(-SHOWN).reverse()
  const kept = work.outbox.filter((w) => w.form.driverId === driverId).slice(-SHOWN).reverse()
  if (!mine.length && !kept.length) return null
  return (
    <section className="grid gap-1 rounded-lg border px-4 py-3">
      <h2 className="text-[13px] font-semibold">{t('driver.mine')}</h2>
      <ul>
        {kept.map((w) => (
          <li key={w.id}>
            <a
              href={href(`conductor/${w.test ? casePath(w.test) : `${encodeURIComponent(driverId)}/${w.id}`}`)}
              className="flex min-h-11 items-center justify-between gap-3 border-t"
            >
              <span className="font-semibold text-link underline underline-offset-3 tabular-nums">{money(w.form.amount)}</span>
              <Badge tone="neutral" icon={Clock}>{t('signal.pending')}</Badge>
            </a>
          </li>
        ))}
        {mine.map((r) => (
          <li key={r.id}>
            <a
              href={href(`conductor/${r.test ? casePath(r.test) + (r.setup ? `/${r.id}` : '') : `${encodeURIComponent(driverId)}/${r.id}`}`)}
              className="flex min-h-11 items-center justify-between gap-3 border-t"
            >
              <span className="font-semibold text-link underline underline-offset-3 tabular-nums">{money(r.amount)}</span>
              <StateBadge state={stageOf(r)} forDriver />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

const HEAD: Record<Stage, { icon: LucideIcon; tone: Tone }> = {
  approved: { icon: Check, tone: 'success' },
  granted: { icon: Check, tone: 'success' },
  asked: { icon: Clock, tone: 'warning' },
  rejected: { icon: Ban, tone: 'destructive' },
  denied: { icon: Ban, tone: 'destructive' },
}

function Result({ request, note, again, onNext, onFix, onAgain }: {
  request: NewRequest
  note: ReactNode
  again: string
  /** To another case, leaving this one as it is */
  onNext?: () => void
  onFix: (form: RequestForm) => void
  onAgain: () => void
}) {
  const { t } = useTranslation()
  const { model, ask } = useApp()
  const [asking, setAsking] = useState(false)
  const reason = useReason()
  // The answer takes the place of the form without changing the address, so it brings itself into view.
  useEffect(() => {
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true })
  }, [])
  const stage = stageOf(request)
  const reasons = request.decision.findings.filter((f) => f.action === 'reject')
  const advice = [...new Set(reasons.map((f) => rejectDo(t, f)))]
  const site = model.look.sites.get(request.siteId)?.name ?? request.siteId
  const { cardId, vehicleId, driverId, siteId, liters, amount, odometer, fuel } = request
  const fix = () => onFix({ cardId, vehicleId, driverId, siteId, liters, amount, odometer, fuel })
  const { icon, tone } = HEAD[stage]
  const another = onNext && <Button size="phone" onClick={onNext}>{t('driver.nextCase')}</Button>
  const second = onNext ? 'secondary' : 'primary'
  const send = () => {
    const why = reason.read()
    if (why) ask(request.id, why)
  }
  return (
    <>
      <div className="grid flex-1 content-start gap-5 px-4 py-5">
        <Answer icon={icon} tone={tone} title={t(`driver.${stage}`)}>
          <p className="text-base">{t(request.outcome === 'cancelled' ? 'driver.cancelledText' : request.paid ? 'driver.paidText' : `driver.${stage}Text`, { amount: money(amount), site })}</p>
          {stage === 'granted' && !request.paid && <p>{t('driver.grantedOnce', { date: day(request.at) })}</p>}
        </Answer>
        {request.offline && (
          <Alert tone="info" title={t('signal.sent')}>
            <p>{t(request.offline.paid && request.paid ? 'signal.joined' : 'signal.sentText', { date: dayHour(request.offline.at) })}</p>
          </Alert>
        )}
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
        <RequestCard
          title={t('driver.details')}
          rows={[
            [t('driver.request'), requestName(request.id)],
            [t('driver.station'), site],
            [t('driver.liters'), [number(liters), fuel && word('fuel', fuel)].filter(Boolean).join(' · ')],
            [t('purchases.amount'), money(amount)],
          ]}
        />
        <a className={cn(linkStyle, 'justify-self-center')} href={href(`admin/cargas/${encodeURIComponent(request.id)}`)}>
          {t('driver.seeAsAdmin')}
        </a>
        {note}
        {canPay(request) && <Simulated>{t(request.offline?.paid && request.paid ? 'signal.joinedDemo' : request.paid ? 'driver.paidSimulated' : 'driver.simulated')}</Simulated>}
        {stage === 'asked' && <Simulated>{t('driver.askedDemo')}</Simulated>}
      </div>
      <PhoneFooter>
        {stage !== 'rejected' ? (
          <>
            {another}
            <Button size="phone" variant={second} onClick={onAgain}>{again}</Button>
          </>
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
          <>
            {another}
            <Button size="phone" variant={second} onClick={fix}>{t('driver.fix')}</Button>
          </>
        )}
      </PhoneFooter>
    </>
  )
}
