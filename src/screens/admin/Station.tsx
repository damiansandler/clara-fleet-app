import { Ban, Check, Trash2 } from 'lucide-react'
import { type ReactNode, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { BackLink } from '@/components/BackLink'
import { CELL, Frame, HEAD, ROW, TABLE, TH } from '@/components/Frame'
import { Legend, Named } from '@/components/Tip'
import { Alert, Badge, Button, Card, LinkButton, linkStyle } from '@/components/ui'
import { netCharge, round2 } from '@/data/operations'
import { cn } from '@/lib/cn'
import { capital, dateRange, longDate, money, number, word } from '@/lib/format'
import { href, withReturn } from '@/lib/router'
import { litersOf } from '@/metrics/cards'
import { blockedBy, comparePrices, fuelsOf, overcharged, upcoming } from '@/rules/stations'
import { Metric } from './Fact'
import { Kind } from './Kind'
import { Layout } from './Layout'
import { listPath } from './list-path'
import { Movements } from './Movements'
import { PriceDialog } from './PriceDialog'
import { Pays, Place, Saving } from './StationPrice'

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
  const columns = [
    { name: t('prices.pays'), tip: 'pays' },
    { name: t('prices.list'), tip: 'listPrice' },
    { name: t('prices.savingName'), tip: 'saving' },
    { name: t('prices.place'), tip: 'compared' },
  ] as const
  const stations = model.data.sites.filter((s) => s.type !== 'tank')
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
          <Metric name={<Named name={t('nav.purchases')} tip="stationPurchases" />} main={number(purchases.length)} note={t('vehicle.inPeriod')} />
          <Metric name={<Named name={t('driver.liters')} tip="liters" />} main={number(litersOf(purchases), 0)} note={t('station.litersNote')} />
          <Metric name={<Named name={t('dashboard.spend')} tip="spend" />} main={money(spent)} note={t('station.spentNote')} />
        </div>
        {over.count > 0 ? (
          <Alert tone="warning" title={t('station.over', { count: over.count, n: number(over.count), amount: money(over.amount) })}>
            <p>{t('station.overText')}</p>
          </Alert>
        ) : (
          purchases.length > 0 && <p className="text-subtle-foreground">{t('station.overNone')}</p>
        )}
      </section>

      <Frame
        title={t('station.prices')}
        text={t('station.pricesText')}
        aside={<Button variant="secondary" size="small" onClick={() => setEditing('')}>{t('station.addFuel')}</Button>}
        foot={id in work.fleet.stations && (
          <Alert tone="info" title={t('station.changed')}>
            <LinkButton className="justify-self-start" onClick={() => resetPrices(id)}>{t('station.reset')}</LinkButton>
          </Alert>
        )}
      >
        {fuels.length === 0 && <p className="px-4 py-3">{t('station.noFuels')}</p>}
        {fuels.length > 0 && (
          <>
          <Legend of={columns} />
          <table className={TABLE}>
            <thead className="max-md:hidden">
              <tr className={HEAD}>
                <th className={TH}>{t('fleet.fuel')}</th>
                {columns.map((c) => <th key={c.tip} className={TH}><Named {...c} /></th>)}
                <th className={TH}><span className="sr-only">{t('exports.actions')}</span></th>
              </tr>
            </thead>
            <tbody className="tabular-nums max-md:block">
              {fuels.map((fuel) => {
                const price = comparePrices(stations, fuel, today).get(id)!
                const { state } = price
                const next = upcoming(site, fuel, today)
                const name = word('fuel', fuel)
                const action = t(state === 'expired' ? 'station.renew' : state === 'agreed' ? 'station.edit' : 'station.add')
                const line = (label: string, value: ReactNode) => (
                  <td className={cn(CELL, 'max-md:flex max-md:flex-wrap max-md:justify-between max-md:gap-x-4')}>
                    <span className="text-[13px] text-subtle-foreground md:hidden">{t(label)}</span>
                    <div className="max-md:ml-auto max-md:text-right">{value}</div>
                  </td>
                )
                return (
                  <tr key={fuel} className={cn(ROW, 'max-md:gap-1.5')}>
                    <td className={cn(CELL, 'font-semibold')}>{capital(name)}</td>
                    {line('prices.pays', (
                      <>
                        <Pays price={price} />
                        {next && <div className="text-[13px] font-medium text-info">{t('station.next', { date: longDate(next.agreedFrom!), price: money(next.agreed!) })}</div>}
                      </>
                    ))}
                    {line('prices.list', price.list != null ? <span className="whitespace-nowrap">{money(price.list)}</span> : <span className="text-subtle-foreground">{t('prices.unknown')}</span>)}
                    {line('prices.savingName', <Saving price={price} />)}
                    {line('prices.place', <Place price={price} city={site.city} />)}
                    <td className={CELL}>
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="secondary" size="small" className="min-h-8 px-3 whitespace-nowrap" aria-label={`${action}: ${name}`} onClick={() => setEditing(fuel)}>{action}</Button>
                        <button
                          type="button"
                          title={t('station.remove')}
                          aria-label={`${t('station.remove')}: ${name}`}
                          onClick={() => setPrice(id, { fuel, removed: true })}
                          className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-destructive-bg hover:text-destructive max-md:size-11"
                        >
                          <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          </>
        )}
      </Frame>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Card className="grid gap-3 shadow-card">
          <h2>{t('nav.purchases')}</h2>
          <Movements purchases={purchases} />
        </Card>
        <Card className="grid gap-3 shadow-card">
          <h2><Named name={t('station.blockedTitle')} tip="blocking" /></h2>
          {blocked.length === 0 ? (
            <p className="text-subtle-foreground">{t('station.blockedNone')}</p>
          ) : (
            <ul>
              {blocked.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center justify-between gap-x-4 border-t py-2 first:border-t-0">
                  <span>{f.name}</span>
                  <a href={href(withReturn(`admin/reglas?${new URLSearchParams({ flota: f.id, regla: 'blocked-site' })}`))} className={linkStyle}>{t('detail.seeRule')}</a>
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
