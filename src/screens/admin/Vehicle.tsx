import { Ban, Check, Minus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { BackLink } from '@/components/BackLink'
import { Named } from '@/components/Tip'
import { Badge, Button, Card, linkStyle, Plate } from '@/components/ui'
import { litersOf } from '@/metrics/cards'
import { cn } from '@/lib/cn'
import { capital, dateRange, day, longDate, number, word } from '@/lib/format'
import { go, href, withReturn } from '@/lib/router'
import { yardVehicles } from '@/metrics/spending'
import { inForceOn } from '@/rules/assignments'
import { isCardBlockedAt, isRetiredOn } from '@/rules/decide'
import { ChangedBy, RetireDialog } from './ChangeDialog'
import { VehicleCost } from './Cost'
import { VehicleTrack } from './VehicleTrack'
import { Fact, Metric } from './Fact'
import { Kind } from './Kind'
import { Layout } from './Layout'
import { listPath } from './list-path'
import { Movements } from './Movements'
import { NewRequests } from './NewRequests'

const TABS = ['general', 'data'] as const
type Tab = (typeof TABS)[number]

export function Vehicle({ id, tab }: { id: string; tab: string }) {
  const { t } = useTranslation()
  const { model, work } = useApp()
  const { data, look, closing } = model
  const v = look.vehicles.get(id)
  const chosen: Tab = tab === 'datos' ? 'data' : 'general'
  const back = <BackLink path={listPath('admin/vehiculos')} name={t('vehicle.back')} />
  const [changing, setChanging] = useState(false)
  if (!v) return <Layout section="vehicles">{back}<p>{t('vehicle.missing')}</p></Layout>

  const today = closing.slice(0, 10)
  const retired = isRetiredOn(v, today)
  const fleet = data.fleets.find((f) => f.id === v.fleetId)
  const range = dateRange(model.period.from, model.period.to)
  const purchases = model.purchases.filter((p) => p.settled.vehicleId === id)
  const assignments = data.assignments.filter((a) => a.vehicleId === id)
  const yard = yardVehicles(data).has(id)
  const change = work.fleet.vehicles[id]

  return (
    <Layout section="vehicles">
      {back}
      <div className="-mt-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <Kind of="vehicles" />
          <h1 tabIndex={-1}>{v.plate}</h1>
          <p className="text-subtle-foreground">{v.model} · {fleet?.name ?? v.fleetId}</p>
          <ChangedBy change={change} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {retired ? (
            <Badge tone="neutral" icon={Minus}>{v.retiredOn ? t('fleet.retiredSince', { date: day(v.retiredOn) }) : t('fleet.retired')}</Badge>
          ) : (
            <Badge tone="success" icon={Check}>{t('fleet.active')}</Badge>
          )}
          <Button variant="secondary" size="small" onClick={() => setChanging(true)}>{t(retired ? 'change.activate' : 'change.retire')}</Button>
        </div>
      </div>
      <RetireDialog vehicleId={id} retired={retired} open={changing} onClose={() => setChanging(false)} />
      <NewRequests test={(r) => r.vehicleId === id} />
      <nav aria-label={t('vehicle.tabs')} className="flex gap-6 border-b">
        {TABS.map((x) => (
          <a
            key={x}
            href={href(`admin/vehiculos/${encodeURIComponent(id)}${x === 'data' ? '?ver=datos' : ''}`)}
            aria-current={x === chosen ? 'page' : undefined}
            className="-mb-px border-b-2 border-transparent py-2.5 font-medium text-muted-foreground aria-[current]:border-link aria-[current]:font-semibold aria-[current]:text-link"
          >
            {t(`vehicle.${x}`)}
          </a>
        ))}
      </nav>
      {chosen === 'general' ? (
        <>
          <VehicleCost id={id} />
          <section className="grid gap-3">
            <h2>{t('vehicle.summary')} <span className="font-normal text-subtle-foreground">{range}</span></h2>
            <div className="grid rounded-xl border bg-card max-md:divide-y md:grid-cols-3 md:divide-x md:py-2">
              <Metric name={<Named name={t('nav.purchases')} tip="vehiclePurchases" />} main={number(purchases.length)} note={t('vehicle.inPeriod')} />
              <Metric name={<Named name={t('fleet.fuel')} tip="liters" />} main={t('units.liters', { n: number(litersOf(purchases), 0) })} note={capital(word('fuel', v.fuel))} />
              <Metric name={<Named name={t('vehicle.pending')} tip="pending" />} main={number(purchases.filter((p) => ['review', 'waiting'].includes(p.state)).length)} note={t('vehicle.pendingText')} />
            </div>
          </section>
          <VehicleTrack id={id} purchases={purchases} />
          <div className="grid items-start gap-4 xl:grid-cols-2">
            <Card className="grid gap-3 shadow-card">
              <h2>{t('nav.purchases')}</h2>
              <Movements purchases={purchases} />
            </Card>
              <Card className="grid gap-3 shadow-card">
                <h2><Named name={t('vehicle.people')} tip="people" /></h2>
                {assignments.length === 0 && <p className="text-subtle-foreground">{t(yard ? 'fleet.ownTank' : 'fleet.nobody')}</p>}
                <ul>
                  {assignments.map((a) => {
                    const card = look.cards.get(a.cardId)
                    const blocked = card && isCardBlockedAt(card, closing)
                    const now = inForceOn(a, today)
                    return (
                      <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 border-t py-2 first:border-t-0">
                        <a href={href(withReturn(`admin/conductores?conductor=${encodeURIComponent(a.driverId)}`))} className={cn(linkStyle, 'justify-self-start py-0')}>
                          {a.driverName}
                        </a>
                        {!now ? (
                          <Badge tone="neutral" icon={Minus}>{t('vehicle.ended')}</Badge>
                        ) : blocked ? (
                          <Badge tone="destructive" icon={Ban}>{t('fleet.cardBlocked')}</Badge>
                        ) : (
                          <Badge tone="success" icon={Check}>{t('fleet.cardActive')}</Badge>
                        )}
                        <span className="col-span-2 text-[13px] text-subtle-foreground tabular-nums">
                          <a href={href(withReturn(`admin/tarjetas/${encodeURIComponent(a.cardId)}`))} className={cn(linkStyle, 'py-0')}>{t('driver.card', { id: a.cardId })}</a>
                          {' · '}
                          {[
                            card?.form && t(`fleet.form.${card.form}`, { defaultValue: card.form }).toLowerCase(),
                            `${t('fleet.shift')}: ${t(`fleet.${a.shift}`, { defaultValue: a.shift }).toLowerCase()}`,
                            a.validFrom && t(a.validTo ? 'vehicle.fromTo' : 'vehicle.from', { from: longDate(a.validFrom), to: a.validTo ? longDate(a.validTo) : '' }),
                          ].filter(Boolean).join(' · ')}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </Card>
          </div>
        </>
      ) : (
        <VehicleData id={id} retired={retired} />
      )}
    </Layout>
  )
}

function VehicleData(props: { id: string; retired: boolean }) {
  const { t } = useTranslation()
  const { model } = useApp()
  const v = model.look.vehicles.get(props.id)!
  const fleet = model.data.fleets.find((f) => f.id === v.fleetId)
  const none = <span className="font-normal text-subtle-foreground">{t('fleet.unknown')}</span>
  return (
    <div className="grid items-start gap-4 xl:grid-cols-2">
      <Card className="shadow-card">
        <h2 className="mb-2">{t('fleet.fuel')}</h2>
        <dl>
          <Fact name={t('vehicle.uses')}>{capital(word('fuel', v.fuel))}</Fact>
          <Fact name={<Named name={t('fleet.tank')} tip="tankSize" />}>{v.tankLiters == null ? none : t('units.liters', { n: number(v.tankLiters) })}</Fact>
          <Fact name={<Named name={t('vehicle.expected')} tip="expected" />}>{v.expectedKmPerL == null ? none : t('vehicle.kmPerLiter', { n: number(v.expectedKmPerL) })}</Fact>
        </dl>
      </Card>
      <Card className="shadow-card">
        <h2 className="mb-2">{t('vehicle.identity')}</h2>
        <dl>
          <Fact name={t('vehicle.plate')}><Plate>{v.plate}</Plate></Fact>
          <Fact name={t('vehicle.model')}>{v.model}</Fact>
          <Fact name={t('period.fleet')}>{fleet?.name ?? v.fleetId}</Fact>
          <Fact name={<Named name={t('vehicle.company')} tip="company" />}>{fleet?.legalEntity || none}</Fact>
          <Fact name={<Named name={t('vehicle.costCenter')} tip="costCenter" />}>{fleet?.costCenter || none}</Fact>
          <Fact name={<Named name={t('fleet.state')} tip="vehicleState" />}>
            {props.retired ? (v.retiredOn ? t('fleet.retiredSince', { date: longDate(v.retiredOn) }) : t('fleet.retired')) : t('fleet.active')}
          </Fact>
        </dl>
        {props.retired && <p className="mt-2 text-[13px] text-subtle-foreground">{t('vehicle.retiredText')}</p>}
      </Card>
    </div>
  )
}

export const openVehicle = (id: string) => go(`admin/vehiculos/${encodeURIComponent(id)}`)
