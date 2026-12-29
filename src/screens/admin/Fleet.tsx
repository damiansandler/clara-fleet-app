import { Ban, Check, Minus } from 'lucide-react'
import { type ReactNode, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { Badge, Button, linkStyle, Plate, Select } from '@/components/ui'
import type { Assignment } from '@/data/types'
import { capital, day, dayHour, longDate, money, number, word } from '@/lib/format'
import { go, href } from '@/lib/router'
import { yardVehicles } from '@/metrics/spending'
import { inForceOn } from '@/rules/assignments'
import { isCardBlockedAt, isRetiredOn } from '@/rules/decide'
import { policiesOn } from '@/rules/policies'
import { priceOn } from '@/rules/prices'
import { cn } from '@/lib/cn'
import { cardSpending } from '@/metrics/cards'
import { DriverPanel } from './DriverPanel'
import { openVehicle } from './Vehicle'
import { Layout } from './Layout'
import { LimitDialog } from './LimitDialog'

const TABS = ['vehicles', 'drivers', 'cards', 'stations'] as const
type Tab = (typeof TABS)[number]
/** The addresses are in Spanish, like the rest of the app. */
const PATHS: Record<Tab, string> = { vehicles: 'vehiculos', drivers: 'conductores', cards: 'tarjetas', stations: 'estaciones' }

interface Table {
  columns: string[]
  rows: { id: string; cells: ReactNode[]; open?: () => void }[]
}

export function Fleet({ tab, fleetId, driverId }: { tab: Tab; fleetId: string; driverId: string }) {
  const { t } = useTranslation()
  const { model } = useApp()
  const [card, setCard] = useState<string | null>(null)
  const { data } = model
  const fleets = data.fleets.filter((f) => [...data.vehicles, ...data.cards].some((x) => x.fleetId === f.id))
  const fleet = fleets.some((f) => f.id === fleetId) ? fleetId : ''
  const tables = useTables(fleet, setCard)
  const { columns, rows } = tables[tab]()

  return (
    <Layout section={tab}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex-[1_1_300px]">
          <h1 tabIndex={-1}>{t(`nav.${tab}`)}</h1>
          <p className="text-subtle-foreground">{t(`fleet.${tab}Intro`, { date: longDate(model.closing) })}</p>
        </div>
        <Select
          id="fleet-fleet"
          label={t('period.fleet')}
          className="max-md:w-full"
          value={fleet}
          onChange={(e) => go(`admin/${PATHS[tab]}${e.target.value ? `?flota=${e.target.value}` : ''}`)}
        >
          <option value="">{t('period.allFleets')}</option>
          {fleets.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </Select>
      </div>
      {tab === 'stations' && (
        <p className="text-subtle-foreground">
          {t('fleet.stationsText')}{' '}
          <a href={href(`admin/reglas?${new URLSearchParams({ flota: fleet, regla: 'blocked-site' })}`)} className={linkStyle}>
            {t('nav.rules')}
          </a>
        </p>
      )}
      {rows.length === 0 ? (
        <p>{t('fleet.none')}</p>
      ) : (
        <table className="w-full border-collapse max-md:block">
          <thead className="max-md:hidden">
            <tr className="border-b text-left text-xs text-muted-foreground">
              {columns.map((c) => (
                <th key={c} className="p-3 font-semibold">{t(c)}</th>
              ))}
            </tr>
          </thead>
          <tbody className="max-md:grid max-md:gap-2">
            {rows.map((r) => (
              <tr
                key={r.id}
                onClick={r.open}
                className={cn(r.open && 'cursor-pointer hover:bg-accent', 'max-md:grid max-md:gap-1.5 max-md:rounded-xl max-md:border max-md:px-4 max-md:py-3.5 md:border-b')}
              >
                {r.cells.map((cell, i) => (
                  <td key={columns[i]} className="tabular-nums max-md:flex max-md:flex-wrap max-md:justify-between max-md:gap-x-4 md:px-3 md:py-2.5">
                    <span className="text-[13px] text-subtle-foreground md:hidden">{t(columns[i])}</span>
                    <div className="max-md:text-right">{cell}</div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {tab === 'drivers' && data.assignments.some((a) => a.driverId === driverId) && (
        <DriverPanel id={driverId} onClose={() => go(`admin/conductores${fleet ? `?flota=${fleet}` : ''}`)} />
      )}
      {card && (
        <LimitDialog fleetId={model.look.cards.get(card)?.fleetId ?? ''} cardId={card} open onClose={() => setCard(null)} />
      )}
    </Layout>
  )
}

const Sub = ({ children }: { children: ReactNode }) => <div className="text-[13px] text-subtle-foreground">{children}</div>

/** What each tab shows, with the assignments and prices in force on the closing day. */
function useTables(fleet: string, onLimit: (cardId: string) => void): Record<Tab, () => Table> {
  const { t } = useTranslation()
  const { model, work } = useApp()
  const { data, look, closing } = model
  const today = closing.slice(0, 10)
  const inFleet = (x: { fleetId: string } | undefined) => !fleet || x?.fleetId === fleet
  const fleetName = (id = '') => data.fleets.find((f) => f.id === id)?.name ?? id
  const current = data.assignments.filter((a) => inForceOn(a, today))
  const live = (id: string) => {
    const card = look.cards.get(id)
    return !!card && !isCardBlockedAt(card, closing)
  }
  const plates = (list: Assignment[]) => [...new Set(list.map((a) => look.vehicles.get(a.vehicleId)?.plate ?? a.vehicleId))]
  const names = (list: Assignment[]) => [...new Set(list.map((a) => a.driverName))]
  const lines = (list: string[], empty: string) =>
    list.length ? list.map((x) => <div key={x}>{x}</div>) : <span className="text-subtle-foreground">{t(empty)}</span>

  const byCard = useMemo(() => cardSpending(model.purchases), [model])
  const driverPath = (id: string) => `admin/conductores?${new URLSearchParams({ ...(fleet && { flota: fleet }), conductor: id })}`
  return {
    vehicles: () => {
      const yard = yardVehicles(data)
      return {
        columns: ['fleet.vehicle', 'period.fleet', 'fleet.fuel', 'fleet.driver', 'fleet.card', 'fleet.state'],
        rows: data.vehicles.filter(inFleet).map((v) => {
          const own = current.filter((a) => a.vehicleId === v.id)
          const cards = [...new Set(own.map((a) => a.cardId).filter(live))]
          const retired = isRetiredOn(v, today)
          return {
            id: v.id,
            open: () => openVehicle(v.id),
            cells: [
              <>
                <a href={href(`admin/vehiculos/${encodeURIComponent(v.id)}`)} className={linkStyle} onClick={(e) => e.stopPropagation()}>{v.plate}</a>
                <Sub>{v.model}</Sub>
              </>,
              fleetName(v.fleetId),
              <>
                {capital(word('fuel', v.fuel))}
                {v.tankLiters != null && <Sub>{t('fleet.tank')}: {t('units.liters', { n: number(v.tankLiters) })}</Sub>}
              </>,
              lines(names(own), 'fleet.nobody'),
              cards.length ? lines(cards, '') : <span className="text-subtle-foreground">{t(yard.has(v.id) ? 'fleet.ownTank' : 'fleet.noCard')}</span>,
              retired ? (
                <Badge tone="neutral" icon={Minus}>
                  {v.retiredOn ? t('fleet.retiredSince', { date: day(v.retiredOn) }) : t('fleet.retired')}
                </Badge>
              ) : (
                <Badge tone="success" icon={Check}>{t('fleet.active')}</Badge>
              ),
            ],
          }
        }),
      }
    },
    drivers: () => {
      const people = new Map(data.assignments.map((a) => [a.driverId, a.driverName]))
      return {
        columns: ['fleet.driver', 'fleet.vehicle', 'fleet.card', 'fleet.shift', 'period.fleet'],
        rows: [...people]
          .map(([id, name]) => {
            const own = current.filter((a) => a.driverId === id)
            const last = own[0] ?? data.assignments.findLast((a) => a.driverId === id)!
            // A retired vehicle is still in the assignments, but it can't be driven.
            const usable = own.filter((a) => {
              const v = look.vehicles.get(a.vehicleId)
              return v && !isRetiredOn(v, today)
            })
            return { id, name, own, usable, fleetId: look.cards.get(last.cardId)?.fleetId ?? '' }
          })
          .filter(inFleet)
          .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
          .map(({ id, name, own, usable, fleetId }) => ({
            id,
            open: () => go(driverPath(id)),
            cells: [
              <a href={href(driverPath(id))} className={linkStyle} onClick={(e) => e.stopPropagation()}>{name}</a>,
              usable.length ? plates(usable).map((p) => <Plate key={p}>{p}</Plate>) : <span className="text-subtle-foreground">{t('fleet.noVehicle')}</span>,
              lines([...new Set(own.map((a) => a.cardId).filter(live))], 'fleet.noCard'),
              lines([...new Set(own.map((a) => t(`fleet.${a.shift}`, { defaultValue: a.shift })))], 'fleet.nobody'),
              fleetName(fleetId),
            ],
          })),
      }
    },
    cards: () => ({
      columns: ['fleet.card', 'fleet.type', 'fleet.driver', 'fleet.vehicle', 'fleet.state', 'fleet.cardSpent', 'fleet.limit'],
      rows: data.cards.filter(inFleet).map((c) => {
        const own = current.filter((a) => a.cardId === c.id)
        const limit = work.limits[c.id] ?? c.limit
        const noLimit = capital(t('limit.none'))
        return {
          id: c.id,
          cells: [
            <>
              <b className="font-semibold">{c.id}</b>
              <Sub>{fleetName(c.fleetId)}</Sub>
            </>,
            c.form ? t(`fleet.form.${c.form}`, { defaultValue: c.form }) : <span className="text-subtle-foreground">{t('fleet.unknown')}</span>,
            lines(names(own), 'fleet.nobody'),
            own.length ? plates(own).map((p) => <Plate key={p}>{p}</Plate>) : <span className="text-subtle-foreground">{t('fleet.noVehicle')}</span>,
            live(c.id) ? (
              <Badge tone="success" icon={Check}>{t('fleet.cardActive')}</Badge>
            ) : (
              <Badge tone="destructive" icon={Ban}>
                {c.blockedAt ? t('fleet.cardBlockedSince', { date: dayHour(c.blockedAt) }) : t('fleet.cardBlocked')}
              </Badge>
            ),
            <b className="font-semibold whitespace-nowrap">{money(byCard.get(c.id) ?? 0)}</b>,
            <div className="flex items-center justify-between gap-x-3 whitespace-nowrap max-md:flex-wrap">
              <span>
                {limit == null ? noLimit : money(limit)}
                {c.id in work.limits && <Sub>{t('fleet.limitBefore', { amount: c.limit == null ? noLimit : money(c.limit) })}</Sub>}
              </span>
              <Button variant="secondary" size="small" aria-label={t('fleet.changeLimitOf', { card: c.id })} onClick={() => onLimit(c.id)}>
                {t('rules.change')}
              </Button>
            </div>,
          ],
        }
      }),
    }),
    stations: () => {
      const blockedBy = (siteId: string) =>
        data.fleets.filter((f) => inFleet({ fleetId: f.id }) && policiesOn(data.policies, f.id, 'blocked_site', today).some((p) => p.value === siteId))
      // With a fleet chosen, the stations of the cities where it buys.
      const cities = new Set(model.purchases.filter((p) => p.op.fleetId === fleet).map((p) => look.sites.get(p.op.siteId)?.city))
      return {
        columns: ['fleet.station', 'fleet.price', 'fleet.state'],
        rows: data.sites
          .filter((s) => s.type !== 'tank' && (!fleet || cities.has(s.city) || blockedBy(s.id).length > 0))
          .map((s) => {
            const blocked = blockedBy(s.id)
            return {
              id: s.id,
              cells: [
                <>
                  <b className="font-semibold">{s.name}</b>
                  <Sub>{s.city}</Sub>
                </>,
                <div className="grid gap-1.5">
                  {[...new Set(s.prices.map((p) => p.fuel))].map((fuel) => {
                    const p = priceOn(s, fuel, today)
                    return (
                      <div key={fuel}>
                        {capital(word('fuel', fuel))}:{' '}
                        {p?.agreed != null ? (
                          <>
                            <b className="font-semibold">{t('fleet.agreed', { price: money(p.agreed) })}</b>
                            {p.agreedUntil && ` ${t('fleet.until', { date: longDate(p.agreedUntil) })}`}
                          </>
                        ) : (
                          p?.list != null && t('fleet.listPrice', { price: money(p.list) })
                        )}
                        <Sub>
                          {p?.agreed != null
                            ? p.list != null && t('fleet.listPrice', { price: money(p.list) })
                            : p?.expiredOn
                              ? t('fleet.expired', { date: longDate(p.expiredOn) })
                              : t('fleet.notAgreed')}
                        </Sub>
                      </div>
                    )
                  })}
                </div>,
                blocked.length ? (
                  <Badge tone="destructive" icon={Ban}>{t('fleet.blockedIn', { fleets: blocked.map((f) => f.name).join(', ') })}</Badge>
                ) : (
                  <Badge tone="success" icon={Check}>{t('fleet.allowed')}</Badge>
                ),
              ],
            }
          }),
      }
    },
  }
}
