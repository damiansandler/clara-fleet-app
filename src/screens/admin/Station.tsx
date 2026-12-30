import { Ban, Check, Clock, Minus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { BackLink } from '@/components/BackLink'
import { Alert, Badge, Button, Card, LinkButton, linkStyle } from '@/components/ui'
import { netCharge, round2 } from '@/data/operations'
import { capital, dateRange, longDate, money, number, word } from '@/lib/format'
import { href } from '@/lib/router'
import { litersOf } from '@/metrics/cards'
import { priceOn } from '@/rules/prices'
import { blockedBy, fuelsOf, overcharged, priceState, upcoming } from '@/rules/stations'
import { Metric } from './Fact'
import { Kind } from './Kind'
import { Layout } from './Layout'
import { listPath } from './list-path'
import { Movements } from './Movements'
import { PriceDialog } from './PriceDialog'

const STATE = {
  agreed: { tone: 'success', icon: Check },
  expired: { tone: 'warning', icon: Clock },
  none: { tone: 'neutral', icon: Minus },
} as const

/** One station: what was bought there, what it charges and who can't use it. */
export function Station({ id }: { id: string }) {
  const { t } = useTranslation()
  const { model, work, setPrice, resetPrices } = useApp()
  // Null: closed. Empty: adding a fuel.
  const [editing, setEditing] = useState<string | null>(null)
  const site = model.look.sites.get(id)
  const purchases = useMemo(() => model.purchases.filter((p) => p.op.siteId === id), [model, id])
  const back = <BackLink path={listPath('admin/estaciones')} name={t('station.back')} />
  if (!site) return <Layout section="stations">{back}<p>{t('station.missing')}</p></Layout>

  const today = model.closing.slice(0, 10)
  const blocked = blockedBy(model, id, today)
  const over = overcharged(purchases)
  const spent = round2(purchases.reduce((s, p) => s + (netCharge(p.op) ?? 0), 0))
  const fuels = fuelsOf(site)
  return (
    <Layout section="stations">
      {back}
      <div className="-mt-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <Kind of="stations" />
          <h1 tabIndex={-1}>{site.name}</h1>
          <p className="text-subtle-foreground">{site.city}</p>
        </div>
        {blocked.length ? (
          <Badge tone="destructive" icon={Ban}>{t('station.blockedIn', { count: blocked.length, n: number(blocked.length) })}</Badge>
        ) : (
          <Badge tone="success" icon={Check}>{t('fleet.allowed')}</Badge>
        )}
      </div>
      <section className="grid gap-3">
        <h2>{t('vehicle.summary')} <span className="font-normal text-subtle-foreground">{dateRange(model.period.from, model.period.to)}</span></h2>
        <div className="grid rounded-xl border bg-card max-md:divide-y md:grid-cols-3 md:divide-x md:py-2">
          <Metric name={t('nav.purchases')} main={number(purchases.length)} note={t('vehicle.inPeriod')} />
          <Metric name={t('driver.liters')} main={number(litersOf(purchases), 0)} note={t('station.litersNote')} />
          <Metric name={t('dashboard.spend')} main={money(spent)} note={t('station.spentNote')} />
        </div>
        {over.count > 0 ? (
          <Alert tone="warning" title={t('station.over', { count: over.count, n: number(over.count), amount: money(over.amount) })}>
            <p>{t('station.overText')}</p>
          </Alert>
        ) : (
          purchases.length > 0 && <p className="text-subtle-foreground">{t('station.overNone')}</p>
        )}
      </section>

      <Card className="grid gap-3 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex-[1_1_280px]">
            <h2>{t('station.prices')}</h2>
            <p className="text-subtle-foreground">{t('station.pricesText')}</p>
          </div>
          <Button variant="secondary" size="small" onClick={() => setEditing('')}>{t('station.addFuel')}</Button>
        </div>
        {fuels.length === 0 && <p>{t('station.noFuels')}</p>}
        <ul>
          {fuels.map((fuel) => {
            const p = priceOn(site, fuel, today)
            const state = priceState(p)
            const next = upcoming(site, fuel, today)
            const name = word('fuel', fuel)
            return (
              <li key={fuel} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t py-3 first:border-t-0">
                <div className="grid flex-[1_1_260px] gap-0.5 tabular-nums">
                  <span className="flex flex-wrap items-center gap-2">
                    <b className="font-semibold">{capital(name)}</b>
                    <Badge {...STATE[state]}>{t(`station.${state}`)}</Badge>
                  </span>
                  {p?.agreed != null && (
                    <span>
                      {t('fleet.agreed', { price: money(p.agreed) })}
                      {p.agreedUntil && ` ${t('fleet.until', { date: longDate(p.agreedUntil) })}`}
                    </span>
                  )}
                  {state === 'expired' && <span>{t('fleet.expired', { date: longDate(p!.expiredOn!) })}</span>}
                  {next && <span className="font-medium text-info">{t('station.next', { date: longDate(next.agreedFrom!), price: money(next.agreed!) })}</span>}
                  <span className="text-[13px] text-subtle-foreground">
                    {p?.list != null ? t('fleet.listPrice', { price: money(p.list) }) : t('station.noList')}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <Button
                    variant="secondary"
                    size="small"
                    aria-label={`${t(state === 'expired' ? 'station.renew' : state === 'agreed' ? 'station.edit' : 'station.add')}: ${name}`}
                    onClick={() => setEditing(fuel)}
                  >
                    {t(state === 'expired' ? 'station.renew' : state === 'agreed' ? 'station.edit' : 'station.add')}
                  </Button>
                  <LinkButton aria-label={`${t('station.remove')}: ${name}`} onClick={() => setPrice(id, { fuel, removed: true })}>{t('station.remove')}</LinkButton>
                </div>
              </li>
            )
          })}
        </ul>
        {id in work.fleet.stations && (
          <Alert tone="info" title={t('station.changed')}>
            <LinkButton className="justify-self-start" onClick={() => resetPrices(id)}>{t('station.reset')}</LinkButton>
          </Alert>
        )}
      </Card>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Card className="grid gap-3 shadow-card">
          <h2>{t('nav.purchases')}</h2>
          <Movements purchases={purchases} from={`desde=estacion&de=${encodeURIComponent(id)}`} />
        </Card>
        <Card className="grid gap-3 shadow-card">
          <h2>{t('station.blockedTitle')}</h2>
          {blocked.length === 0 ? (
            <p className="text-subtle-foreground">{t('station.blockedNone')}</p>
          ) : (
            <ul>
              {blocked.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center justify-between gap-x-4 border-t py-2 first:border-t-0">
                  <span>{f.name}</span>
                  <a href={href(`admin/reglas?${new URLSearchParams({ flota: f.id, regla: 'blocked-site' })}`)} className={linkStyle}>{t('detail.seeRule')}</a>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <PriceDialog site={site} fuel={editing ?? ''} open={editing != null} onClose={() => setEditing(null)} />
    </Layout>
  )
}
