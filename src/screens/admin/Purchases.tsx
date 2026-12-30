import { CELL, Frame, HEAD, ROW, TABLE, TH } from '@/components/Frame'
import { Check, Sparkles } from 'lucide-react'
import { type ReactNode, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp, type View } from '@/app-state'
import { findingTitle } from '@/components/finding-text'
import { RequestBadges, StateBadge } from '@/components/state-badge'
import { Named } from '@/components/Tip'
import { Badge, Button, Card, InfoTip, linkStyle, LinkButton, Plate, Select } from '@/components/ui'
import type { Purchase } from '@/data/model'
import { cn } from '@/lib/cn'
import { day, dayHour, money, number, requestName } from '@/lib/format'
import { useKept } from '@/lib/places'
import { go, href, withReturn } from '@/lib/router'
import { stageOf } from '@/rules/exception'
import { unpaid } from '@/rules/payment'
import { inPeriod } from '@/metrics/spending'
import { notesOf, reasonsOf, waitsFor } from '@/closing/pending'
import { AskReceipt } from './AskReceipt'
import { SectionTitle } from './Kind'
import { Layout } from './Layout'
import { NoData } from './NoData'
import { PeriodPicker } from './PeriodPicker'

const PAGE = 100
const FILTERS = ['all', 'review', 'documents', 'charge', 'ready', 'exported'] as const

/** The filter it belongs to */
const groupOf = (p: Purchase) => waitsFor(p) ?? p.state

export function Purchases() {
  const { t } = useTranslation()
  const { model, work, view, setView } = useApp()
  const { state, fleetId, period } = view

  const inFleet = useMemo(
    () => model.purchases.filter((p) => !fleetId || p.op.fleetId === fleetId).reverse(),
    [model, fleetId],
  )
  const pending = (p: Purchase) => p.state === 'review' || p.state === 'waiting'
  // Pending purchases are always in sight, whatever the dates.
  const visible = useMemo(() => inFleet.filter((p) => pending(p) || inPeriod(p.op.at, period)), [inFleet, period])
  const requests = unpaid(work.requests).filter((r) => !fleetId || model.look.cards.get(r.cardId)?.fleetId === fleetId).reverse()
  // Someone is standing at the station: those go first.
  requests.sort((a, b) => Number(stageOf(b) === 'asked') - Number(stageOf(a) === 'asked'))

  const reasons = new Map<string, number>()
  for (const p of visible) if (p.state === 'review') for (const r of reasonsOf(p)) reasons.set(r, (reasons.get(r) ?? 0) + 1)
  const reason = state === 'review' && reasons.has(view.reason) ? view.reason : ''

  const shown = visible.filter(
    (p) => (state === 'all' || groupOf(p) === state) && (!reason || reasonsOf(p).includes(reason)),
  )
  const count = (f: View['state']) =>
    f === 'all' ? visible.length + requests.length : visible.filter((p) => groupOf(p) === f).length
  const active = new Set([...model.purchases.map((p) => p.op.fleetId), ...work.requests.map((r) => model.look.cards.get(r.cardId)?.fleetId)])
  const fleets = model.data.fleets.filter((f) => active.has(f.id))
  const outside = shown.some((p) => !inPeriod(p.op.at, period))

  // How far each list was opened, so that coming back from a fill-up finds its row again
  const filters = JSON.stringify([state, reason, fleetId, period])
  const [opened, setOpened] = useKept('list', { filters, limit: PAGE })
  const limit = opened.filters === filters ? opened.limit : PAGE
  const news = state === 'all' ? requests : []
  // What is pending shows anyway, so the list may not be empty
  const noneInside = (state === 'all' || state === 'ready' || state === 'exported') && ![...shown.map((p) => p.op), ...news].some((x) => inPeriod(x.at, period))

  const newTag = <Badge tone="info" icon={Sparkles}>{t('purchases.new')}</Badge>

  return (
    <Layout section="purchases">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <SectionTitle of="purchases" />
        <PeriodPicker />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label={t('purchases.filters')} className="flex flex-wrap gap-2">
          {FILTERS.filter((f) => f !== 'exported' || state === f || count(f) > 0).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={state === f}
              onClick={() => setView({ state: f, reason: '' })}
              className="min-h-9 rounded-full border border-border-strong bg-white px-3.5 text-[13px] font-medium tabular-nums aria-pressed:border-foreground aria-pressed:bg-accent aria-pressed:font-semibold max-md:min-h-11"
            >
              {t(`purchases.${f}`)} <b>{number(count(f))}</b>
            </button>
          ))}
          <span className="grid place-items-center"><InfoTip what={t('purchases.state')}>{t('tips.states')}</InfoTip></span>
        </div>
        <Select
          id="list-fleet"
          label={t('period.fleet')}
          hideLabel
          className="max-md:w-full md:ml-auto"
          value={fleetId}
          onChange={(e) => setView({ fleetId: e.target.value, reason: '' })}
        >
          <option value="">{t('period.allFleets')}</option>
          {fleets.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </Select>
      </div>

      {state === 'review' && reasons.size > 0 && (
        <Reasons reasons={reasons} chosen={reason} onChoose={(r) => setView({ reason: r })} />
      )}
      {(state === 'documents' || state === 'charge' || ((state === 'ready' || state === 'exported') && shown.length > 0)) && (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-xl border bg-card px-4 py-3">
          <p className="flex-[1_1_320px]">
            <b className="font-semibold">{t(`purchases.next.${state}`)}</b>{' '}
            <span className="text-muted-foreground">{t(`purchases.next.${state}Text`)}</span>
          </p>
          {state === 'ready' && <Button onClick={() => go('admin/contabilidad')}>{t('closing.download')}</Button>}
          {state === 'exported' && <Button variant="secondary" onClick={() => go('admin/contabilidad')}>{t('exports.see')}</Button>}
        </div>
      )}
      {noneInside && <NoData />}
      {outside && <p className="text-subtle-foreground">{t('purchases.always')}</p>}

      {news.length + shown.length === 0 ? (
        !noneInside && <p className="py-6">{t('purchases.none')}</p>
      ) : (
        <Frame>
        <table className={TABLE}>
          <thead className="max-md:hidden">
            <tr className={HEAD}>
              <th className={TH}>{t('purchases.purchase')}</th>
              <th className={TH}>{t('purchases.vehicle')}</th>
              <th className={cn(TH, 'text-right')}>{t('purchases.amount')}</th>
              <th className={cn(TH, 'w-[34%]')}><Named name={t('purchases.state')} tip="state" /></th>
            </tr>
          </thead>
          <tbody className="max-md:block">
            {news.map((r) => (
              <Row
                key={r.id}
                id={r.id}
                date={day(r.at)}
                tag={newTag}
                plate={model.look.vehicles.get(r.vehicleId)?.plate}
                driver={driverName(model.data.assignments, r.driverId)}
                station={model.look.sites.get(r.siteId)?.name ?? r.siteId}
                amount={r.amount}
                badge={<RequestBadges request={r} />}
                note={r.decision.findings.filter((f) => f.action === 'reject').map((f) => findingTitle(t, f)).join('. ')}
              />
            ))}
            {shown.slice(0, limit).map((p) => {
              const { op } = p
              const vehicle = p.settled.vehicleId ? model.look.vehicles.get(p.settled.vehicleId) : null
              return (
                <Row
                  key={op.id}
                  id={op.id}
                  date={dayHour(op.at)}
                  tag={p.stage && newTag}
                  plate={vehicle?.plate}
                  driver={op.request ? driverName(model.data.assignments, op.request.driverId) : t('driver.card', { id: op.cardId })}
                  station={model.look.sites.get(op.siteId)?.name ?? op.siteId}
                  amount={p.amount}
                  badge={<StateBadge state={p.state} />}
                  note={[
                    ...(p.stage ? [t('payment.mark')] : []),
                    ...notesOf(p).map((r) => t(`reason.${r}`)),
                    ...(p.state !== 'exported' && p.exported ? [t('exports.before')] : []),
                    ...((p.state === 'ready' || p.state === 'exported') && p.settled.answers.length ? [t('detail.resolved')] : []),
                    ...(work.reviewed.includes(op.id) ? [t('detail.reviewed')] : []),
                  ].join('. ')}
                  action={state === 'documents' ? <AskReceipt purchase={p} /> : undefined}
                />
              )
            })}
          </tbody>
        </table>
        </Frame>
      )}
      {shown.length > limit && (
        <Button variant="secondary" className="justify-self-center" onClick={() => setOpened({ filters, limit: limit + PAGE })}>
          {t('app.more')}
        </Button>
      )}
    </Layout>
  )
}

export const driverName = (assignments: { driverId: string; driverName: string }[], id: string) =>
  assignments.find((a) => a.driverId === id)?.driverName ?? id

function Row(props: {
  id: string
  date: string
  tag?: ReactNode
  plate?: string
  driver: string
  station: string
  amount: number
  badge: ReactNode
  note: string
  action?: ReactNode
}) {
  const path = withReturn(`admin/cargas/${encodeURIComponent(props.id)}`)
  const sub = 'text-[13px] text-subtle-foreground'
  const cell = cn(CELL, 'md:h-16')
  return (
    // The whole row opens it with the mouse. The link is what the keyboard and screen readers use.
    <tr
      onClick={() => go(path)}
      className={cn(ROW, 'cursor-pointer hover:bg-accent max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-3 max-md:gap-y-2')}
    >
      <td className={cell}>
        <a href={href(path)} className={cn(linkStyle, 'mr-2')} onClick={(e) => e.stopPropagation()}>
          {requestName(props.id)}
        </a>
        {props.tag}
        <div className={cn(sub, 'tabular-nums')}>{props.date}</div>
      </td>
      <td className={cn(cell, 'max-md:order-3 max-md:col-span-2')}>
        {props.plate && <Plate>{props.plate}</Plate>} {props.driver}
        <div className={sub}>{props.station}</div>
      </td>
      <td className={cn(cell, 'text-right whitespace-nowrap tabular-nums max-md:font-semibold')}>{money(props.amount)}</td>
      <td className={cn(cell, 'max-md:order-4 max-md:col-span-2')}>
        {props.badge}
        {props.note && <div className={cn(sub, 'mt-0.5')}>{props.note}</div>}
        {props.action && <div className="mt-1.5">{props.action}</div>}
      </td>
    </tr>
  )
}

function Reasons(props: { reasons: Map<string, number>; chosen: string; onChoose: (reason: string) => void }) {
  const { t } = useTranslation()
  const list = [...props.reasons].sort((a, b) => b[1] - a[1])
  return (
    <Card className="grid gap-2 px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2><Named name={t('purchases.why')} tip="whyReview" /></h2>
        {props.chosen ? (
          <LinkButton onClick={() => props.onChoose('')}>{t('purchases.whyAll')}</LinkButton>
        ) : (
          <span className="py-1 text-subtle-foreground">{t('purchases.whyText')}</span>
        )}
      </div>
      <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
        {list.map(([reason, n]) => (
          <button
            key={reason}
            type="button"
            aria-pressed={props.chosen === reason}
            onClick={() => props.onChoose(props.chosen === reason ? '' : reason)}
            className="-mx-2 grid min-h-11 grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 rounded-md p-2 text-left hover:bg-accent aria-pressed:bg-accent aria-pressed:font-semibold aria-pressed:ring-1 aria-pressed:ring-foreground"
          >
            <span className="flex items-center gap-1.5">
              {props.chosen === reason && <Check className="size-4" aria-hidden />}
              {t(`reason.${reason}`)}
            </span>
            <b className="tabular-nums">{number(n)}</b>
            <span className="col-span-2 h-2 overflow-hidden rounded bg-muted">
              <span className="block h-full rounded bg-chart-1" style={{ width: `${(n / list[0][1]) * 100}%` }} />
            </span>
          </button>
        ))}
      </div>
    </Card>
  )
}
