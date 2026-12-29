import { type ReactNode, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp, type View } from '@/app-state'
import { Card, InfoTip, Select } from '@/components/ui'
import { round2 } from '@/data/operations'
import { capital, money, number, word } from '@/lib/format'
import { go } from '@/lib/router'
import { spending } from '@/metrics/spending'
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
  const { model, setView } = useApp()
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
  const tile = (state: 'review' | 'waiting', count: number, amount: string, note: string) => (
    <button
      type="button"
      onClick={() => open(state)}
      className="grid content-start gap-1 rounded-xl border bg-card p-4 text-left tabular-nums transition-colors hover:border-input"
    >
      <span className="font-semibold">{t(`dashboard.${state}`)}</span>
      <span className="text-[28px]/[34px] font-bold">{number(count)}</span>
      <b className="text-[15px] font-semibold">{amount}</b>
      <span className="text-[13px] text-subtle-foreground">{note}</span>
    </button>
  )
  return (
    <section className={group}>
      <h2 className="flex items-center gap-0.5">
        {t('dashboard.todo')}
        <InfoTip what={t('dashboard.todo')}>{t('dashboard.todoInfo')}</InfoTip>
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {tile('review', review.length, total(review), t('dashboard.reviewText'))}
        {tile('waiting', waiting.length, total(waiting), missing.join(` ${t('app.and')} `) || t('dashboard.waitingNone'))}
      </div>
    </section>
  )
}

function Summary() {
  const { t } = useTranslation()
  const { model, view, setView } = useApp()
  const operations = useMemo(() => model.purchases.map((p) => p.op), [model])
  const labels = useMemo(() => new Map(model.purchases.map((p) => [p.op.id, p.labels])), [model])
  const data = useMemo(
    () => spending(model.data, operations, labels, view.period, view.summaryFleet),
    [model, operations, labels, view.period, view.summaryFleet],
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
