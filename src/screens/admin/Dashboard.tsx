import type { TFunction } from 'i18next'
import { type ReactNode, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp, type View } from '@/app-state'
import { Card, Dialog, InfoTip, Select } from '@/components/ui'
import { vehiclesOf } from '@/data/model'
import { round2 } from '@/data/operations'
import { cn } from '@/lib/cn'
import { capital, dayHour, money, number, word } from '@/lib/format'
import { go } from '@/lib/router'
import { spending } from '@/metrics/spending'
import { type Tank, tanks } from '@/metrics/tanks'
import { stageOf } from '@/rules/exception'
import { Layout } from './Layout'
import { PeriodPicker } from './PeriodPicker'
import { SpendingByFleet } from './SpendingByFleet'
import { SpendingOverTime } from './SpendingOverTime'

const group = 'grid gap-4 md:rounded-2xl md:border md:bg-card md:p-5 md:shadow-card max-md:border-t max-md:border-border-strong max-md:pt-6'

export function Dashboard() {
  const { t } = useTranslation()
  return (
    <Layout section="dashboard">
      <div>
        <h1 tabIndex={-1}>{t('nav.dashboard')}</h1>
        <p className="text-subtle-foreground">{t('dashboard.intro')}</p>
      </div>
      <ToDo />
      <Summary />
    </Layout>
  )
}

function ToDo() {
  const { t } = useTranslation()
  const { model, work, setView } = useApp()
  const [showTanks, setShowTanks] = useState(false)
  const all = useMemo(() => tanks(model.data), [model.data])
  const wrong = all.filter((x) => x.problem)
  const asked = work.requests.filter((r) => stageOf(r) === 'asked')
  const of = (state: string) => model.purchases.filter((p) => p.state === state)
  const review = of('review')
  const waiting = of('waiting')
  const total = (list: typeof review) => money(round2(list.reduce((s, p) => s + p.amount, 0)))
  const noCharge = waiting.filter((p) => p.labels.papersReasons.includes('no-charge')).length
  const missing = [
    noCharge && t('dashboard.noCharge', { n: number(noCharge) }),
    waiting.length - noCharge && t('dashboard.noDocuments', { n: number(waiting.length - noCharge) }),
  ].filter(Boolean)
  const open = (state: View['state']) => {
    setView({ state, reason: '', fleetId: '' })
    go('admin/cargas')
  }
  // With a single request there is nothing to choose: it opens straight away.
  const openAsked = () => (asked.length === 1 ? go(`admin/cargas/${encodeURIComponent(asked[0].id)}`) : open('all'))
  const tile = (name: string, count: string, amount: string, note: string, onClick: () => void, urgent = false) => (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'grid content-start gap-1 rounded-xl border bg-card p-4 text-left tabular-nums transition-colors hover:border-input',
        urgent && 'border-warning bg-warning-bg',
      )}
    >
      <span className="font-semibold">{name}</span>
      <span className="text-[28px]/[34px] font-bold">{count}</span>
      {amount && <b className="text-[15px] font-semibold">{amount}</b>}
      <span className="text-[13px] text-subtle-foreground">{note}</span>
    </button>
  )
  return (
    <section className={group}>
      <h2 className="flex items-center gap-0.5">
        {t('dashboard.todo')}
        <InfoTip what={t('dashboard.todo')}>{t('dashboard.todoInfo')}</InfoTip>
      </h2>
      <div className={cn('grid gap-3 sm:grid-cols-2', all.length ? 'lg:grid-cols-4' : 'lg:grid-cols-3')}>
        {tile(
          t('dashboard.asked'),
          number(asked.length),
          asked.length ? money(round2(asked.reduce((s, r) => s + r.amount, 0))) : '',
          t(asked.length ? 'dashboard.askedNote' : 'dashboard.askedNone'),
          openAsked,
          asked.length > 0,
        )}
        {tile(t('dashboard.review'), number(review.length), total(review), t('dashboard.reviewText'), () => open('review'))}
        {tile(
          t('dashboard.waiting'),
          number(waiting.length),
          total(waiting),
          missing.join(` ${t('app.and')} `) || t('dashboard.waitingNone'),
          () => open('waiting'),
        )}
        {all.length > 0 &&
          tile(
            t('dashboard.tanks'),
            wrong.length ? number(wrong.length) : t('dashboard.tanksNone'),
            '',
            wrong.map((x) => difference(t, x)).join('. ') || t('dashboard.tanksOk'),
            () => setShowTanks(true),
          )}
      </div>
      <Dialog open={showTanks} onClose={() => setShowTanks(false)} title={t('dashboard.tanks')} closable>
        <p className="text-subtle-foreground">{t('dashboard.tanksText')}</p>
        {(wrong.length ? wrong : all).map((x) => (
          <TankCount key={x.siteId} tank={x} />
        ))}
      </Dialog>
    </section>
  )
}

const difference = (t: TFunction, tank: Tank) =>
  t(tank.missing >= 0 ? 'dashboard.tankMissing' : 'dashboard.tankExtra', { city: tank.city || tank.name, n: number(Math.abs(tank.missing)) })

function TankCount({ tank }: { tank: Tank }) {
  const { t } = useTranslation()
  const row = (name: string, value: number, strong = false) => (
    <div className={cn('flex justify-between gap-4 border-t py-2', strong && 'font-semibold')}>
      <dt>{name}</dt>
      <dd>{t('units.liters', { n: number(value) })}</dd>
    </div>
  )
  return (
    <section className="grid gap-2">
      <h3 className="font-semibold">{tank.name}</h3>
      <dl className="tabular-nums">
        {row(t('dashboard.tankHad'), tank.had)}
        {row(t('dashboard.tankIn'), tank.in)}
        {row(t('dashboard.tankOut'), tank.out)}
        {row(t('dashboard.tankExpected'), tank.expected, true)}
        {row(t('dashboard.tankMeasured', { date: dayHour(tank.readingAt) }), tank.measured, true)}
        {row(t('dashboard.tankDiff'), Math.abs(tank.missing), true)}
      </dl>
      {tank.tolerance != null && (
        <p className="text-subtle-foreground">{t('dashboard.tankTolerance', { n: number(tank.tolerance) })}</p>
      )}
    </section>
  )
}

function Summary() {
  const { t } = useTranslation()
  const { model, view, setView } = useApp()
  const operations = useMemo(() => model.purchases.map((p) => p.op), [model])
  const vehicleOf = useMemo(() => vehiclesOf(model.purchases), [model])
  const data = useMemo(
    () => spending(model.data, operations, vehicleOf, view.period, view.summaryFleet),
    [model, operations, vehicleOf, view.period, view.summaryFleet],
  )
  const fleets = model.data.fleets.filter((f) => operations.some((o) => o.fleetId === f.id))

  return (
    <section className={group}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <h2 className="pt-1">{t('dashboard.summary')}</h2>
        <div className="flex flex-wrap items-start gap-2 max-md:w-full">
          <Select
            id="summary-fleet"
            label={t('period.fleet')}
            className="max-md:w-full"
            value={view.summaryFleet}
            onChange={(e) => setView({ summaryFleet: e.target.value })}
          >
            <option value="">{t('period.allFleets')}</option>
            {fleets.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </Select>
          <PeriodPicker />
        </div>
      </div>
      {data.charged === 0 ? (
        <Card>
          <b className="font-semibold">{t('dashboard.empty')}</b>
          <p className="text-subtle-foreground">{t('dashboard.emptyText')}</p>
        </Card>
      ) : (
        <>
          <Metrics data={data} />
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
            <SpendingOverTime data={data} period={view.period} />
            <SpendingByFleet all={data} />
          </div>
        </>
      )}
    </section>
  )
}

function Metrics({ data }: { data: ReturnType<typeof spending> }) {
  const { t } = useTranslation()
  const missing = data.purchases - data.charged
  const metric = (title: string, info: ReactNode, children: ReactNode) => (
    <div className="grid content-start gap-1 px-5 py-3 tabular-nums">
      <span className="flex items-center gap-0.5 text-[13px] font-medium text-muted-foreground">
        {title}
        <InfoTip what={title}>{info}</InfoTip>
      </span>
      {children}
    </div>
  )
  return (
    <div className="grid rounded-xl border max-md:divide-y md:grid-cols-[1fr_1.45fr_1fr] md:divide-x md:py-2">
      {metric(
        t('dashboard.spend'),
        <>
          <p>{t('dashboard.spendInfo')}</p>
          {missing > 0 && <p>{t('dashboard.spendMissing', { count: missing, n: number(missing) })}</p>}
          {data.shop > 0 && <p>{t('dashboard.spendShop', { amount: money(data.shop) })}</p>}
        </>,
        <>
          <span className="text-2xl font-bold">{money(data.total)}</span>
          <span className="text-subtle-foreground">
            {t('dashboard.charged', { count: data.charged, n: number(data.charged) })}
          </span>
        </>,
      )}
      {metric(
        t('dashboard.price'),
        <p>{t('dashboard.priceInfo', { count: data.pricedPurchases, n: number(data.pricedPurchases) })}</p>,
        data.prices.length ? (
          <span className="flex flex-wrap gap-x-6 gap-y-2">
            {data.prices.map((p) => (
              <span key={p.fuel} className="grid">
                <b className="text-xl font-bold">{money(p.perLiter)}</b>
                <span className="text-subtle-foreground">{capital(word('fuel', p.fuel))}</span>
              </span>
            ))}
          </span>
        ) : (
          <span>{t('dashboard.noPrice')}</span>
        ),
      )}
      {metric(
        t('dashboard.vehicles'),
        <>
          <p>{t('dashboard.vehiclesInfo')}</p>
          {data.yardVehicles > 0 && <p>{t('dashboard.yard', { count: data.yardVehicles, n: number(data.yardVehicles) })}</p>}
        </>,
        <span className="text-2xl font-bold">
          {t('dashboard.vehiclesOf', { n: number(data.vehiclesWithPurchases), total: number(data.vehiclesInUse) })}
        </span>,
      )}
    </div>
  )
}
