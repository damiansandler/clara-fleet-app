import { ChevronDown, WifiOff } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { cn } from '@/lib/cn'
import { hour, longDate, number } from '@/lib/format'
import { matches } from '@/lib/search'
import { type CaseCode, type CaseGroup, type DemoCase, groupOf, isRejected, runCase } from '@/rules/demo-cases'
import { stageOf } from '@/rules/exception'
import type { drivers, NewRequest } from '@/rules/new-request'
import { StateBadge } from './state-badge'
import { Actions, Badge, Button, Dialog, Field, LinkButton, Plate } from './ui'

const GROUPS: CaseGroup[] = ['approved', 'exception', 'never', 'offline']
/** With something worth saying beforehand */
const DETAIL: CaseCode[] = ['odometer', 'expired-price', 'no-signal']
const SHOWN = 6

type People = ReturnType<typeof drivers>

/** What to try, beside the phone. On a small screen it goes above it, closed. */
export function TestCases(props: {
  cases: DemoCase[]
  people: People
  current?: CaseCode
  /** It is about to be sent again: what counts is the answer it would get now */
  retrying?: boolean
  driverId?: string
  onCase: (code: CaseCode) => void
  onAgain: (code: CaseCode) => void
  onDriver: (id: string) => void
  onRestart: () => void
}) {
  const { t } = useTranslation()
  const { model, work } = useApp()
  const [open, setOpen] = useState(false)
  const [searching, setSearching] = useState(!props.cases.length)
  const [asking, setAsking] = useState(false)
  const { cases, current } = props

  const requestOf = (code: string) => work.requests.find((r) => r.test === code && !r.setup)
  const state = (r: NewRequest | undefined, code: string) =>
    work.outbox.some((w) => w.test === code) ? <Badge tone="warning" icon={WifiOff}>{t('signal.pending')}</Badge> : r ? <StateBadge state={stageOf(r)} forDriver /> : <span className="text-[13px] whitespace-nowrap text-subtle-foreground">{t('driver.untried')}</span>

  /** With the rules as they are now the answer may be another one. Unless the request is no longer the one of the case. */
  const changed = (c: DemoCase, r: NewRequest | undefined) => {
    const same = !r || (['siteId', 'liters', 'odometer', 'cardId', 'vehicleId'] as const).every((k) => r[k] === c.form[k])
    if (!same) return t('driver.edited')
    const others = work.requests.filter((other) => other.test !== c.code)
    const now = (r ?? runCase(model, c, others, work.limits).request).decision.outcome === 'rejected'
    const original = isRejected(c.code)
    return now === original ? null : t(original ? 'driver.wasRejected' : 'driver.wasApproved')
  }
  const name = (c: DemoCase) => t(c.earlier.length === 2 ? 'driver.thirdFillup' : `driver.case.${c.code}`)
  const close = (then: () => void) => {
    setOpen(false)
    then()
  }

  const chosen = cases.find((c) => c.code === current)
  return (
    <aside className="min-w-0 max-md:order-first max-md:border-b" aria-label={t('driver.casesTitle')}>
      <button
        type="button"
        aria-expanded={open}
        className="flex min-h-13 w-full items-center gap-3 px-4 py-2 text-left md:hidden"
        onClick={() => setOpen(!open)}
      >
        <span className="min-w-0 flex-1">
          <span className="block text-xs text-subtle-foreground">{t('driver.casesTitle')}</span>
          <b className="block font-semibold">{chosen ? name(chosen) : t('driver.free')}</b>
        </span>
        {chosen && state(requestOf(chosen.code), chosen.code)}
        <ChevronDown className={cn('size-5 shrink-0', open && 'rotate-180')} strokeWidth={1.5} aria-hidden />
      </button>

      <div className={cn('grid gap-5 max-md:px-4 max-md:pt-2 max-md:pb-5', !open && 'max-md:hidden')}>
        <div>
          <h2 className="max-md:hidden">{t('driver.casesTitle')}</h2>
          <p className="text-subtle-foreground">{t(cases.length ? 'driver.casesText' : 'driver.noCases')}</p>
        </div>

        {GROUPS.map((group) => {
          const some = cases.filter((c) => groupOf(c.code) === group)
          if (!some.length) return null
          return (
            <section key={group} className="grid gap-1.5">
              <h3 className="text-[13px] font-semibold text-muted-foreground">{t(`driver.group.${group}`)}</h3>
              <ul className="overflow-clip rounded-xl border bg-card">
                {some.map((c) => {
                  const request = requestOf(c.code)
                  const note = changed(c, props.retrying && c.code === current ? undefined : request)
                  const on = c.code === current
                  return (
                    <li key={c.code} className={cn('border-t border-l-3 border-l-transparent first:border-t-0', on && 'border-l-primary bg-accent')}>
                      <button
                        type="button"
                        aria-current={on || undefined}
                        className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-accent"
                        onClick={() => close(() => props.onCase(c.code))}
                      >
                        <span className="min-w-0">
                          <span className={cn('block', on && 'font-semibold')}>{name(c)}</span>
                          {DETAIL.includes(c.code) && (
                            <span className="block text-[13px] text-subtle-foreground">{t(`driver.caseDetail.${c.code}`)}</span>
                          )}
                          {note && <span className="block text-[13px] text-subtle-foreground">{note}</span>}
                        </span>
                        {state(request, c.code)}
                      </button>
                      {request && (
                        <LinkButton
                          className="mx-4 -mt-2 mb-1.5 text-[13px] max-md:min-h-11"
                          aria-label={`${t('driver.tryAgain')}: ${name(c)}`}
                          onClick={() => close(() => props.onAgain(c.code))}
                        >
                          {t('driver.tryAgain')}
                        </LinkButton>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}

        <div className="flex flex-wrap gap-x-6">
          <LinkButton className="min-h-11" aria-expanded={searching} onClick={() => setSearching(!searching)}>
            {t('driver.otherDriver')}
          </LinkButton>
          {work.requests.length > 0 && (
            <LinkButton className="min-h-11" onClick={() => setAsking(true)}>
              {t('driver.restart')}
            </LinkButton>
          )}
        </div>
        {searching && <DriverSearch people={props.people} current={props.driverId} onPick={(id) => close(() => props.onDriver(id))} />}

        <p className="text-[13px] text-subtle-foreground">
          {t('driver.guideDate', { date: longDate(model.closing), time: hour(model.closing) })}
        </p>
      </div>

      <Dialog open={asking} onClose={() => setAsking(false)} title={t('driver.restartTitle')}>
        <p>{t('driver.restartText')}</p>
        <Actions>
          <Button variant="secondary" onClick={() => setAsking(false)}>{t('app.cancel')}</Button>
          <Button
            onClick={() => {
              setAsking(false)
              close(props.onRestart)
            }}
          >
            {t('driver.restart')}
          </Button>
        </Actions>
      </Dialog>
    </aside>
  )
}

/** Any driver of the data, to make a request from scratch. */
function DriverSearch({ people, current, onPick }: { people: People; current?: string; onPick: (id: string) => void }) {
  const { t } = useTranslation()
  const { model } = useApp()
  const [text, setText] = useState('')
  const found = people
    .map((p) => ({ ...p, vehicles: [...new Set(p.options.map((o) => o.vehicleId))].map((id) => model.look.vehicles.get(id)!) }))
    .filter((p) => matches(text, p.name, ...p.options.map((o) => o.cardId), ...p.vehicles.map((v) => v.plate)))
  return (
    <div className="grid gap-2">
      <Field
        id="driver-search"
        type="search"
        autoComplete="off"
        label={t('driver.searchDriver')}
        help={t('driver.searchDriverHelp')}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <ul className="overflow-clip rounded-xl border bg-card empty:hidden">
        {found.slice(0, SHOWN).map((p) => (
          <li key={p.id} className="border-t first:border-t-0">
            <button
              type="button"
              aria-current={p.id === current || undefined}
              className={cn('flex min-h-11 w-full items-center justify-between gap-3 px-4 py-2 text-left hover:bg-accent', p.id === current && 'bg-accent font-semibold')}
              onClick={() => onPick(p.id)}
            >
              <span className="min-w-0">{p.name}</span>
              <span className="flex flex-wrap justify-end gap-1">
                {p.vehicles.map((v) => (
                  <Plate key={v.id}>{v.plate}</Plate>
                ))}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p role="status" className="text-[13px] text-subtle-foreground empty:hidden">
        {found.length === 0
          ? t('driver.driverNotFound')
          : found.length > SHOWN
            ? t('resolve.vehicle.more', { count: found.length - SHOWN, n: number(found.length - SHOWN) })
            : ''}
      </p>
    </div>
  )
}
