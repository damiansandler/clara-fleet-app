import { Eye } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { Badge, Card, InfoTip, LinkButton, linkStyle } from '@/components/ui'
import { cn } from '@/lib/cn'
import { dateRange, dayHour, money, number, requestName } from '@/lib/format'
import { go, href } from '@/lib/router'
import { chosen, type CostKind, costOf, type Expense, expenses, ownTankLiters } from '@/metrics/costs'
import { inPeriod } from '@/metrics/spending'
import { Metric } from './Fact'
import { PeriodPicker } from './PeriodPicker'

const FIRST = 5
const KINDS: CostKind[] = ['fuel', 'shop', 'toll']

/** What all the vehicles of the list cost, and what has no vehicle yet. */
export function CostSummary({ fleetId }: { fleetId: string }) {
  const { t } = useTranslation()
  const { model, view, setView } = useApp()
  const list = useMemo(() => chosen(expenses(model), view.period, fleetId), [model, view.period, fleetId])
  const cost = costOf(list)
  const none = list.filter((x) => !x.vehicleId)
  const open = none.some((x) => model.byId.get(x.id)?.state === 'review')
  if (!list.length) return <p className="text-subtle-foreground">{t('cost.none')}</p>
  return (
    <div className="grid gap-2 rounded-xl border bg-card px-4 py-3 tabular-nums">
      <p>
        <b className="text-base font-semibold">{t('cost.total')}: {money(cost.total)}</b>
        <InfoTip what={t('cost.total')}>{t('cost.about')}</InfoTip>{' '}
        <span className="text-muted-foreground max-md:block">{t('cost.parts', { fuel: money(cost.fuel), shop: money(cost.shop), toll: money(cost.toll) })}</span>
      </p>
      {none.length > 0 && (
        <p>
          <b className="font-semibold">{t('cost.noVehicle')}:</b>{' '}
          {t('cost.noVehicleText', { count: none.length, n: number(none.length), amount: money(costOf(none).total) })}{' '}
          {open && (
            <LinkButton
              className="py-0"
              onClick={() => {
                setView({ state: 'review', reason: 'no-request', fleetId })
                go('admin/cargas')
              }}
            >
              {t('cost.answer')}
            </LinkButton>
          )}
        </p>
      )}
    </div>
  )
}

/** One vehicle: the total, its three parts and every expense with its date. */
export function VehicleCost({ id }: { id: string }) {
  const { t } = useTranslation()
  const { model, view } = useApp()
  const { period } = view
  const list = useMemo(() => chosen(expenses(model), period).filter((x) => x.vehicleId === id), [model, period, id])
  const liters = useMemo(() => ownTankLiters(model, period).get(id), [model, period, id])
  const cost = costOf(list)
  const doubts = list.filter((x) => x.doubt).length
  const waiting = model.purchases.filter((p) => p.settled.vehicleId === id && p.state !== 'void' && !p.op.clearing && p.op.authorization?.approved !== false && inPeriod(p.op.at, period)).length
  const count = (kind: CostKind) => list.filter((x) => x.kind === kind).length
  const note = 'text-[13px] text-subtle-foreground'
  return (
    <Card className="grid gap-4 shadow-card">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="tabular-nums">
          <h2 className="flex items-center gap-0.5">
            {t('cost.title')}
            <InfoTip what={t('cost.title')}>{t('cost.about')}</InfoTip>
          </h2>
          <p className="text-2xl font-bold">{money(cost.total)}</p>
          <p className={note}>{dateRange(period.from, period.to)}</p>
        </div>
        <PeriodPicker />
      </div>
      {list.length > 0 ? (
        <>
          <div className="grid rounded-xl border max-md:divide-y md:grid-cols-3 md:divide-x">
            {KINDS.map((k) => (
              <Metric key={k} name={t(`cost.${k}`)} main={money(cost[k])} note={t(`cost.${k}Note`, { count: count(k), n: number(count(k)) })} />
            ))}
          </div>
          <Expenses list={list} from={`desde=vehiculo&de=${encodeURIComponent(id)}`} />
        </>
      ) : (
        <p className="text-subtle-foreground">{t('cost.none')}</p>
      )}
      {(doubts > 0 || waiting > 0 || !!liters) && (
        <div className={cn(note, 'grid gap-1')}>
          {doubts > 0 && <p>{t('cost.doubtNote', { count: doubts, n: number(doubts) })}</p>}
          {waiting > 0 && <p>{t('cost.waiting', { count: waiting, n: number(waiting) })}</p>}
          {!!liters && <p>{t('cost.tank', { liters: t('units.liters', { n: number(liters) }) })}</p>}
        </div>
      )}
    </Card>
  )
}

function Expenses({ list, from }: { list: Expense[]; from: string }) {
  const { t } = useTranslation()
  const { model } = useApp()
  const [all, setAll] = useState(false)
  const newest = [...list].reverse()
  const name = (x: Expense) =>
    x.kind === 'shop'
      ? `${t('cost.workshop')}${x.detail ? ` · ${t(`cost.kind.${x.detail}`, { defaultValue: x.detail })}` : ''}`
      : t('cost.plaza', { plaza: x.detail })
  return (
    <div className="grid gap-1">
      <h3 className="text-[15px] font-semibold">{t('cost.list')}</h3>
      <ul className="tabular-nums">
        {(all ? newest : newest.slice(0, FIRST)).map((x) => (
          <li key={x.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 border-t py-2 first:border-t-0">
            {x.kind === 'fuel' ? (
              <span className="flex flex-wrap items-center gap-2">
                <a href={href(`admin/cargas/${encodeURIComponent(x.id)}?${from}`)} className={cn(linkStyle, 'py-0')}>
                  {t('cost.fuel')} · {requestName(x.id)}
                </a>
                {x.doubt && <Badge tone="warning" icon={Eye}>{t('cost.doubt')}</Badge>}
              </span>
            ) : (
              <span className="font-medium">{name(x)}</span>
            )}
            <b className="text-right font-semibold">{money(x.amount)}</b>
            <span className="col-span-2 text-[13px] text-subtle-foreground">
              {dayHour(x.at)}
              {x.kind === 'fuel' && ` · ${model.look.sites.get(x.detail)?.name ?? x.detail}`}
            </span>
          </li>
        ))}
      </ul>
      {newest.length > FIRST && !all && (
        <LinkButton className="justify-self-start" onClick={() => setAll(true)}>{t('cost.seeAll', { n: number(newest.length) })}</LinkButton>
      )}
    </div>
  )
}
