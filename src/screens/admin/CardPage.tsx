import { Ban, Check } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { BackLink } from '@/components/BackLink'
import { Named } from '@/components/Tip'
import { Badge, Button, Card, linkStyle, Plate } from '@/components/ui'
import { vehiclesOf } from '@/data/model'
import { cn } from '@/lib/cn'
import { capital, dateRange, dayHour, money, number } from '@/lib/format'
import { href, withReturn } from '@/lib/router'
import { litersOf } from '@/metrics/cards'
import { spending } from '@/metrics/spending'
import { inForceOn } from '@/rules/assignments'
import { isCardBlockedAt } from '@/rules/decide'
import { BlockDialog, ChangedBy } from './ChangeDialog'
import { Fact, Metric } from './Fact'
import { Kind } from './Kind'
import { Layout } from './Layout'
import { LimitDialog } from './LimitDialog'
import { listPath } from './list-path'
import { Movements } from './Movements'
import { NewRequests } from './NewRequests'
import { SpendingOverTime } from './SpendingOverTime'

/** One card: who uses it, how much it allows and what was spent with it. It's changed here, not in the list. */
export function CardPage({ id }: { id: string }) {
  const { t } = useTranslation()
  const { model, work } = useApp()
  const [dialog, setDialog] = useState<'limit' | 'block' | null>(null)
  const { data, look, closing, period } = model
  const card = look.cards.get(id)
  const purchases = useMemo(() => model.purchases.filter((p) => p.op.cardId === id), [model, id])
  const spent = useMemo(
    () => spending(data, purchases.map((p) => p.op), vehiclesOf(purchases), period),
    [data, purchases, period],
  )
  const back = <BackLink path={listPath('admin/tarjetas')} name={t('card.back')} />
  if (!card) return <Layout section="cards">{back}<p>{t('card.missing')}</p></Layout>

  const today = closing.slice(0, 10)
  const blocked = isCardBlockedAt(card, closing)
  const limit = work.limits[id] ?? card.limit
  const asLimit = (n: number | null) => (n == null ? capital(t('limit.none')) : money(n))
  const people = data.assignments.filter((a) => a.cardId === id && inForceOn(a, today))
  const fleet = data.fleets.find((f) => f.id === card.fleetId)
  const none = <span className="font-normal text-subtle-foreground">{t('fleet.unknown')}</span>
  return (
    <Layout section="cards">
      {back}
      <div className="-mt-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <Kind of="cards" />
          <h1 tabIndex={-1}>{id}{card.last4 && <span className="font-normal"> •••• {card.last4}</span>}</h1>
          <p className="text-subtle-foreground">{fleet?.name ?? card.fleetId}</p>
          <ChangedBy change={work.fleet.cards[id]} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {blocked ? (
            <Badge tone="destructive" icon={Ban}>
              {card.blockedAt ? t('fleet.cardBlockedSince', { date: dayHour(card.blockedAt) }) : t('fleet.cardBlocked')}
            </Badge>
          ) : (
            <Badge tone="success" icon={Check}>{t('fleet.cardActive')}</Badge>
          )}
          <Button variant="secondary" size="small" onClick={() => setDialog('limit')}>{t('detail.changeLimit')}</Button>
          <Button variant="secondary" size="small" onClick={() => setDialog('block')}>{t(blocked ? 'change.unblock' : 'change.block')}</Button>
        </div>
      </div>
      <NewRequests test={(r) => r.cardId === id} />
      <section className="grid gap-3">
        <h2>{t('vehicle.summary')} <span className="font-normal text-subtle-foreground">{dateRange(period.from, period.to)}</span></h2>
        <div className="grid rounded-xl border bg-card max-md:divide-y md:grid-cols-3 md:divide-x md:py-2">
          <Metric name={<Named name={t('dashboard.spend')} tip="cardSpent" />} main={money(spent.total)} note={t('dashboard.charged', { count: spent.charged, n: number(spent.charged) })} />
          <Metric name={<Named name={t('nav.purchases')} tip="cardPurchases" />} main={number(purchases.length)} note={t('units.liters', { n: number(litersOf(purchases), 0) })} />
          <Metric
            name={<Named name={t('fleet.limit')} tip="limit" />}
            main={asLimit(limit)}
            note={id in work.limits ? t('fleet.limitBefore', { amount: asLimit(card.limit) }) : t('card.perPurchase')}
          />
        </div>
      </section>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        {spent.charged > 0 && <SpendingOverTime data={spent} period={period} />}
        <Card className="shadow-card">
          <h2 className="mb-2">{t('card.data')}</h2>
          <dl>
            <Fact name={<Named name={t('fleet.type')} tip="cardType" />}>{card.form ? t(`fleet.form.${card.form}`, { defaultValue: card.form }) : none}</Fact>
            <Fact name={t('fleet.driver')}>
              {people.length === 0 ? (
                <span className="font-normal text-subtle-foreground">{t('fleet.nobody')}</span>
              ) : (
                people.map((a) => (
                  <div key={a.id}>
                    <a href={href(withReturn(`admin/conductores?conductor=${encodeURIComponent(a.driverId)}`))} className={cn(linkStyle, 'py-0')}>{a.driverName}</a>
                    <span className="font-normal text-subtle-foreground">
                      {' '}· {t('fleet.shift')}: {t(`fleet.${a.shift}`, { defaultValue: a.shift }).toLowerCase()}
                    </span>
                  </div>
                ))
              )}
            </Fact>
            <Fact name={t('fleet.vehicle')}>
              {people.length === 0 ? (
                <span className="font-normal text-subtle-foreground">{t('fleet.noVehicle')}</span>
              ) : (
                [...new Set(people.map((a) => a.vehicleId))].map((v) => (
                  <div key={v}>
                    <a href={href(withReturn(`admin/vehiculos/${encodeURIComponent(v)}`))} className={cn(linkStyle, 'py-0')}>
                      <Plate>{look.vehicles.get(v)?.plate ?? v}</Plate>
                    </a>{' '}
                    <span className="font-normal text-subtle-foreground">{look.vehicles.get(v)?.model}</span>
                  </div>
                ))
              )}
            </Fact>
            <Fact name={t('period.fleet')}>{fleet?.name ?? card.fleetId}</Fact>
          </dl>
        </Card>
        <Card className="grid gap-3 shadow-card">
          <h2>{t('nav.purchases')}</h2>
          <Movements purchases={purchases} />
        </Card>
      </div>
      <LimitDialog fleetId={card.fleetId} cardId={id} open={dialog === 'limit'} onClose={() => setDialog(null)} />
      <BlockDialog cardId={id} blocked={blocked} open={dialog === 'block'} onClose={() => setDialog(null)} />
    </Layout>
  )
}
