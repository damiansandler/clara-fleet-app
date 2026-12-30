import { Construction, Eye, Fuel, type LucideIcon, TriangleAlert, Wallet, Wrench } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { Named, type Tip } from '@/components/Tip'
import { Badge, Button, Card, InfoTip, LinkButton, linkStyle } from '@/components/ui'
import { cn } from '@/lib/cn'
import { dateRange, dayHour, money, number, percent, requestName } from '@/lib/format'
import { useKept } from '@/lib/places'
import { go, href, withReturn } from '@/lib/router'
import { chosen, type CostKind, costOf, type Expense, expenses, ownTankLiters } from '@/metrics/costs'
import { inPeriod } from '@/metrics/spending'
import { Metric } from './Fact'
import { PeriodPicker } from './PeriodPicker'

const FIRST = 5
const KINDS: CostKind[] = ['fuel', 'shop', 'toll']
const KIND_TIP: Record<CostKind, Tip> = { fuel: 'costFuel', shop: 'costShop', toll: 'costToll' }

/** What all the vehicles of the list cost, and what has no vehicle yet. */
export function CostSummary({ fleetId }: { fleetId: string }) {
  const { t } = useTranslation()
  const { model, view, setView } = useApp()
  const list = useMemo(() => chosen(expenses(model), view.period, fleetId), [model, view.period, fleetId])
  const cost = costOf(list)
  const none = list.filter((x) => !x.vehicleId)
  const toReview = none.flatMap((x) => model.byId.get(x.id) ?? []).filter((p) => p.state === 'review')
  const open = toReview.length > 0
  // The list opens on their reason, if it's the same for all of them.
  const reasons = [...new Set(toReview.flatMap((p) => p.labels.vehicleReasons))]
  if (!list.length) return <p className="text-subtle-foreground">{t('cost.none')}</p>
  const amount = money(costOf(none).total)
  const what = none.every((x) => x.kind === 'fuel') ? 'cost.noVehicle' : 'cost.noVehicleAny'
  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <CostCard
          icon={Wallet}
          name={t('cost.total')}
          about={t('cost.about')}
          amount={cost.total}
          note={t('cost.totalNote')}
        />
        {KINDS.map((k) => (
          <CostCard key={k} icon={KIND_ICON[k]} name={t(`cost.${k}`)} about={t(`tips.${KIND_TIP[k]}`)} amount={cost[k]} note={t('cost.share', { share: percent(cost.total ? cost[k] / cost.total : 0) })} />
        ))}
      </div>
      {none.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl border border-warning/30 bg-warning-bg px-4 py-3.5 tabular-nums">
          <div className="flex min-w-0 flex-[1_1_300px] items-start gap-3">
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-warning" strokeWidth={1.75} aria-hidden />
            <div>
              <h2 className="text-[15px] font-semibold text-warning"><Named name={t(what, { count: none.length, n: number(none.length), amount })} tip="noVehicle" /></h2>
              <p>{t('cost.noVehicleText', { count: none.length })}</p>
            </div>
          </div>
          {open && (
            <Button
              size="small"
              className="max-md:w-full"
              onClick={() => {
                setView({ state: 'review', reason: reasons.length === 1 ? reasons[0] : '', fleetId })
                go('admin/cargas')
              }}
            >
              {t('cost.answer')}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

/** Each kind of expense keeps its icon in the cards, on the page of the vehicle and in the list. */
const KIND_ICON: Record<CostKind, LucideIcon> = { fuel: Fuel, shop: Wrench, toll: Construction }

const IconTile = ({ icon: Icon, small }: { icon: LucideIcon; small?: boolean }) => (
  <span className={cn('grid shrink-0 place-items-center rounded-lg bg-info-bg text-info', small ? 'size-8' : 'size-9')}>
    <Icon className={small ? 'size-4' : 'size-5'} strokeWidth={1.75} aria-hidden />
  </span>
)

function CostCard(props: { icon: LucideIcon; name: string; about: string; amount: number; note: string }) {
  return (
    <div className="grid min-w-0 content-start gap-2 rounded-xl border bg-card p-4 tabular-nums">
      <div className="flex items-center gap-2.5 max-md:flex-col max-md:items-start max-md:gap-1.5">
        <IconTile icon={props.icon} />
        <span className="flex min-w-0 items-center text-[13px] font-medium text-muted-foreground">
          {props.name}
          <InfoTip what={props.name}>{props.about}</InfoTip>
        </span>
      </div>
      <b className="text-xl font-bold md:text-2xl">{money(props.amount)}</b>
      <span className="text-[13px] text-subtle-foreground">{props.note}</span>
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
              <Metric key={k} name={<span className="flex items-center gap-2.5"><IconTile icon={KIND_ICON[k]} small /><Named name={t(`cost.${k}`)} tip={KIND_TIP[k]} /></span>} main={money(cost[k])} note={t(`cost.${k}Note`, { count: count(k), n: number(count(k)) })} />
            ))}
          </div>
          <Expenses list={list} />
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

function Expenses({ list }: { list: Expense[] }) {
  const { t } = useTranslation()
  const { model } = useApp()
  const [all, setAll] = useKept('expenses', false)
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
          <li key={x.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 border-t py-2 first:border-t-0">
            <span className="row-span-2"><IconTile icon={KIND_ICON[x.kind]} small /></span>
            {x.kind === 'fuel' ? (
              <span className="flex flex-wrap items-center gap-2">
                <a href={href(withReturn(`admin/cargas/${encodeURIComponent(x.id)}`))} className={cn(linkStyle, 'py-0')}>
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
