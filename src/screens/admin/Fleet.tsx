import { Ban, Check, Minus } from 'lucide-react'
import { type ReactNode, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { CELL, Frame, HEAD, ROW, TABLE, TH } from '@/components/Frame'
import { Legend, Named, type Tip } from '@/components/Tip'
import { Badge, Field, LinkButton, linkStyle, Plate, Select } from '@/components/ui'
import type { Assignment } from '@/data/types'
import { cn } from '@/lib/cn'
import { capital, day, dayHour, longDate, money, number, word } from '@/lib/format'
import { applyFilters, type Filterable, optionsOf } from '@/lib/filters'
import { goBack } from '@/lib/places'
import { go, href, replace, returnPath, useRoute, withReturn } from '@/lib/router'
import { yardVehicles } from '@/metrics/spending'
import { inForceOn } from '@/rules/assignments'
import { isCardBlockedAt, isRetiredOn } from '@/rules/decide'
import { blockedBy, comparePrices, fuelsOf } from '@/rules/stations'
import { cardSpending } from '@/metrics/cards'
import { byVehicle, chosen as within, costOf, expenses, ownTankLiters } from '@/metrics/costs'
import { CostSummary } from './Cost'
import { byAmount, CostOrder, orderOf } from './CostOrder'
import { DriverPanel } from './DriverPanel'
import { openVehicle } from './Vehicle'
import { Pays, Place, Saving, ShortPrice } from './StationPrice'
import { SectionTitle } from './Kind'
import { Layout } from './Layout'
import { rememberList } from './list-path'
import { PeriodPicker } from './PeriodPicker'

type Tab = 'vehicles' | 'drivers' | 'cards' | 'stations'
/** The addresses are in Spanish, like the rest of the app. */
const PATHS: Record<Tab, string> = { vehicles: 'vehiculos', drivers: 'conductores', cards: 'tarjetas', stations: 'estaciones' }

const PRICE = { agreed: 'negociado', expired: 'vencido', none: 'sin-negociar' }

interface Row extends Filterable {
  id: string
  /** Null is what this one doesn't have: a dash, and nothing on a phone */
  cells: ReactNode[]
  /** What it cost in the dates chosen, or the price of a liter, to order the list by it */
  cost?: number | null
  open: () => void
}
interface Table {
  columns: string[]
  rows: Row[]
  /** A list to choose from: the label, and the name of each value */
  filters: { id: string; label: string; name: (value: string) => string }[]
  /** A yes or no, for what is only looked for sometimes */
  flags: { id: string; label: string }[]
  /** What the list is about: the prices of all the fuels, or one of them in detail */
  choice?: { id: string; label: string; value: string; options: { value: string; name: string; count: number }[] }
  /** The columns whose name comes from the data */
  names?: Record<string, string>
  /** The explanation of a column */
  tips?: Record<string, Tip>
}

const FLAG = 'solo'

export function Fleet({ tab, fleetId, driverId }: { tab: Tab; fleetId: string; driverId: string }) {
  const { t } = useTranslation()
  const { model } = useApp()
  const { query } = useRoute()
  const wanted = query.get('buscar') ?? ''
  const [text, setText] = useState(wanted)
  // The menu opens the list again without filters, and the browser's back button may bring another search
  const [seen, setSeen] = useState(wanted)
  if (wanted !== seen) {
    setSeen(wanted)
    setText(wanted)
  }
  const { data } = model
  const fleets = data.fleets.filter((f) => [...data.vehicles, ...data.cards].some((x) => x.fleetId === f.id))
  const fleet = fleets.some((f) => f.id === fleetId) ? fleetId : ''
  const { columns, rows, filters, flags, choice, names = {}, tips = {} } = useTables(fleet)[tab]()
  const nameOf = (column: string) => names[column] ?? t(column)
  const base = `admin/${PATHS[tab]}`
  const chosen = Object.fromEntries([...filters.map((f) => f.id), FLAG].map((id) => [id, query.get(id) ?? '']))
  // Prices can only be ordered when they are all of the same fuel.
  const order = tab === 'vehicles' || choice?.value ? orderOf(query) : ''
  const shown = applyFilters(rows, text, chosen)
  if (order) shown.sort(byAmount(order, (r) => r.cost ?? null))
  const active = !!text || Object.values(chosen).some(Boolean)

  const address = (change: Record<string, string>) => {
    const next = new URLSearchParams(Object.entries({ flota: fleet, buscar: text, ...chosen, ...(choice && { [choice.id]: query.get(choice.id) ?? '' }), orden: order, ...change }).filter(([, v]) => v))
    return `${base}${next.size ? `?${next}` : ''}`
  }
  const set = (change: Record<string, string>) => replace(address(change))
  // The way back from a page leads to the list as it was left.
  useEffect(() => rememberList(address({})))
  const from = returnPath(query)

  return (
    <Layout section={tab}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <SectionTitle of={tab} />
          <p className="text-subtle-foreground">{t(`fleet.${tab}Intro`, { date: longDate(model.closing) })}</p>
        </div>
        {tab === 'vehicles' && <PeriodPicker />}
      </div>
      {tab === 'vehicles' && <CostSummary fleetId={fleet} />}
      {tab === 'stations' && (
        <p className="-mt-3 text-subtle-foreground">
          {t('fleet.stationsText')}{' '}
          <a href={href(withReturn(`admin/reglas?${new URLSearchParams({ flota: fleet, regla: 'blocked-site' })}`))} className={linkStyle}>
            {t('nav.rules')}
          </a>
        </p>
      )}
      <div role="search" className="grid gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <Field
            id="list-search"
            type="search"
            autoComplete="off"
            className="min-w-0 flex-[1_1_260px] max-md:basis-full"
            label={t(`filters.search.${tab}`)}
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              set({ buscar: e.target.value })
            }}
          />
          <Select id="fleet-fleet" label={t('period.fleet')} className={SELECT} value={fleet} onChange={(e) => set({ flota: e.target.value })}>
            <option value="">{t('period.allFleets')}</option>
            {fleets.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </Select>
          {filters.map((f) => {
            const options = optionsOf(rows, f.id).map((o) => ({ ...o, name: f.name(o.value) }))
            // With a single value there is nothing to choose.
            if (options.length < 2 && !chosen[f.id]) return null
            return (
              <Select key={f.id} id={`filter-${f.id}`} label={t(f.label)} className={SELECT} value={chosen[f.id]} onChange={(e) => set({ [f.id]: e.target.value })}>
                <option value="">{t('filters.all')}</option>
                {options
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.name} ({number(o.count)})
                    </option>
                  ))}
              </Select>
            )
          })}
        </div>
        {choice && choice.options.length > 1 && (
          <div role="group" aria-label={t(choice.label)} className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[13px] font-medium text-muted-foreground max-md:basis-full" aria-hidden>{t(choice.label)}</span>
            {choice.options.map((o) => (
              <button key={o.value} type="button" aria-pressed={o.value === choice.value} onClick={() => set({ [choice.id]: o.value })} className={PILL}>
                {o.name} <b>{number(o.count)}</b>
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {flags.map((f) => {
            const count = optionsOf(rows, FLAG).find((o) => o.value === f.id)?.count ?? 0
            const on = chosen[FLAG] === f.id
            return count > 0 || on ? (
              <button
                key={f.id}
                type="button"
                aria-pressed={on}
                onClick={() => set({ [FLAG]: on ? '' : f.id })}
                className={PILL}
              >
                {t(f.label)} <b>{number(count)}</b>
              </button>
            ) : null
          })}
          <span role="status" className="text-[13px] text-subtle-foreground tabular-nums">
            {t('filters.shown', { n: number(shown.length), total: number(rows.length) })}
          </span>
          {active && (
            <LinkButton
              onClick={() => {
                setText('')
                set({ buscar: '', ...Object.fromEntries(Object.keys(chosen).map((id) => [id, ''])) })
              }}
            >
              {t('filters.clear')}
            </LinkButton>
          )}
          {tab === 'stations' && choice?.value && (
            <Select id="price-order" label={t('prices.sort')} className="max-md:w-full md:ml-auto md:w-[250px]" value={order} onChange={(e) => set({ orden: e.target.value })}>
              <option value="">{t('prices.byCity')}</option>
              <option value="menor">{t('prices.low')}</option>
              <option value="mayor">{t('prices.high')}</option>
            </Select>
          )}
          {tab === 'vehicles' && <CostOrder first="plate" value={order} onChange={(orden) => set({ orden })} className="max-md:w-full md:ml-auto md:w-[190px]" />}
        </div>
      </div>
      {shown.length === 0 ? (
        <p>{t(active ? 'filters.none' : 'fleet.none')}</p>
      ) : (
        <Frame>
          <Legend of={columns.flatMap((c) => (tips[c] ? [{ name: nameOf(c), tip: tips[c] }] : []))} />
          <table className={TABLE}>
            <thead className="max-md:hidden">
              <tr className={HEAD}>
                {columns.map((c) => (
                  <th key={c} className={TH}>
                    {tips[c] ? <Named name={nameOf(c)} tip={tips[c]} /> : nameOf(c)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="max-md:block">
              {shown.map((r) => (
                // The whole row opens it with the mouse. The link is what the keyboard and screen readers use.
                <tr key={r.id} onClick={r.open} className={cn(ROW, 'cursor-pointer hover:bg-accent max-md:gap-1.5')}>
                  {r.cells.map((cell, i) => (
                    <td key={columns[i]} className={cn(CELL, 'tabular-nums max-md:flex max-md:flex-wrap max-md:justify-between max-md:gap-x-4', cell === null && 'max-md:hidden')}>
                      <span className="flex items-center text-[13px] text-subtle-foreground md:hidden">{nameOf(columns[i])}</span>
                      <div className="max-md:ml-auto max-md:text-right">{cell === null ? <span className="text-subtle-foreground"><span aria-hidden>—</span><span className="sr-only">{t('prices.noFuel')}</span></span> : cell}</div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Frame>
      )}
      {tab === 'drivers' && data.assignments.some((a) => a.driverId === driverId) && (
        <DriverPanel id={driverId} onClose={() => {
            if (from) goBack()
            go(from ?? address({}))
          }} />
      )}
    </Layout>
  )
}

const PILL =
  'min-h-9 rounded-full border border-border-strong bg-white px-3.5 text-[13px] font-medium tabular-nums aria-pressed:border-foreground aria-pressed:bg-accent aria-pressed:font-semibold max-md:min-h-11'
const SELECT = 'min-w-0 flex-[0_1_190px] max-md:flex-[1_1_140px]'

const Sub = ({ children }: { children: ReactNode }) => <div className="text-[13px] text-subtle-foreground">{children}</div>

/** What each tab shows, with the assignments and prices in force on the closing day. */
function useTables(fleet: string): Record<Tab, () => Table> {
  const { t } = useTranslation()
  const { model, work, view } = useApp()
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
  const costs = useMemo(() => byVehicle(within(expenses(model), view.period)), [model, view.period])
  const tank = useMemo(() => ownTankLiters(model, view.period), [model, view.period])
  const uses = useMemo(() => new Set(model.purchases.map((p) => p.op.cardId)), [model])
  const sharing = new Set(
    [...new Set(current.map((a) => a.cardId))].filter((id) => new Set(current.filter((a) => a.cardId === id).map((a) => a.driverId)).size > 1),
  )
  const { query } = useRoute()
  // The filters stay under the panel of a driver.
  const driverPath = (id: string) => {
    const next = new URLSearchParams(query)
    next.set('conductor', id)
    return `admin/conductores?${next}`
  }
  const link = (path: string, name: string) => (
    <a href={href(path)} className={linkStyle} onClick={(e) => e.stopPropagation()}>{name}</a>
  )
  const fuelFilter = { id: 'combustible', label: 'fleet.fuel', name: (v: string) => capital(word('fuel', v)) }
  const named = (id: string, label: string) => ({ id, label, name: (v: string) => t(`filters.${v}`) })
  return {
    vehicles: () => {
      const yard = yardVehicles(data)
      return {
        columns: ['fleet.vehicle', 'period.fleet', 'fleet.fuel', 'fleet.driver', 'fleet.card', 'cost.column', 'fleet.state'],
        tips: { 'fleet.fuel': 'vehicleFuel', 'fleet.driver': 'vehicleDriver', 'fleet.card': 'vehicleCard', 'cost.column': 'costColumn', 'fleet.state': 'vehicleState' },
        filters: [{ id: 'modelo', label: 'vehicle.model', name: (v) => v }, fuelFilter, named('estado', 'fleet.state')],
        flags: [{ id: 'sin-tarjeta', label: 'filters.sin-tarjeta' }],
        rows: data.vehicles.filter(inFleet).map((v) => {
          const own = current.filter((a) => a.vehicleId === v.id)
          const cards = [...new Set(own.map((a) => a.cardId).filter(live))]
          const retired = isRetiredOn(v, today)
          const cost = costOf(costs.get(v.id) ?? []).total
          return {
            id: v.id,
            cost,
            open: () => openVehicle(v.id),
            search: [v.plate, v.model, ...names(own)],
            tags: { modelo: v.model, combustible: v.fuel, estado: retired ? 'retirado' : 'en-uso', solo: cards.length ? [] : 'sin-tarjeta' },
            cells: [
              <>
                {link(`admin/vehiculos/${encodeURIComponent(v.id)}`, v.plate)}
                <Sub>{v.model}</Sub>
              </>,
              fleetName(v.fleetId),
              <>
                {capital(word('fuel', v.fuel))}
                {v.tankLiters != null && <Sub>{t('fleet.tank')}: {t('units.liters', { n: number(v.tankLiters) })}</Sub>}
              </>,
              lines(names(own), 'fleet.nobody'),
              cards.length ? <span className="whitespace-nowrap">{lines(cards, '')}</span> : <span className="text-subtle-foreground">{t(yard.has(v.id) ? 'fleet.ownTank' : 'fleet.noCard')}</span>,
              cost || !tank.get(v.id) ? (
                <b className="font-semibold whitespace-nowrap">{money(cost)}</b>
              ) : (
                <span className="text-subtle-foreground">{t('cost.tankShort', { liters: t('units.liters', { n: number(tank.get(v.id)!, 0) }) })}</span>
              ),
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
        tips: { 'fleet.shift': 'shift' },
        filters: [{ id: 'turno', label: 'fleet.shift', name: (v) => t(`fleet.${v}`, { defaultValue: v }) }],
        flags: [
          { id: 'sin-vehiculo', label: 'filters.sin-vehiculo' },
          { id: 'sin-tarjeta', label: 'filters.sin-tarjeta' },
          { id: 'comparte', label: 'filters.comparte' },
        ],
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
            search: [name, ...plates(own), ...own.map((a) => a.cardId)],
            tags: {
              turno: own.map((a) => a.shift),
              solo: [
                !usable.length && 'sin-vehiculo',
                !own.some((a) => live(a.cardId)) && 'sin-tarjeta',
                own.some((a) => sharing.has(a.cardId)) && 'comparte',
              ].filter((x) => x !== false),
            },
            cells: [
              link(driverPath(id), name),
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
      tips: { 'fleet.type': 'cardType', 'fleet.state': 'cardState', 'fleet.cardSpent': 'cardSpent', 'fleet.limit': 'limit' },
      filters: [{ id: 'tipo', label: 'fleet.type', name: (v) => t(`fleet.form.${v}`, { defaultValue: v }) }, named('estado', 'fleet.state')],
      flags: [
        { id: 'compartida', label: 'filters.compartida' },
        { id: 'sin-uso', label: 'filters.sin-uso' },
      ],
      rows: data.cards.filter(inFleet).map((c) => {
        const own = current.filter((a) => a.cardId === c.id)
        const limit = work.limits[c.id] ?? c.limit
        const noLimit = capital(t('limit.none'))
        return {
          id: c.id,
          open: () => go(`admin/tarjetas/${encodeURIComponent(c.id)}`),
          search: [c.id, c.last4, ...names(own), ...plates(own)],
          tags: {
            tipo: c.form || [],
            estado: live(c.id) ? 'activa' : 'bloqueada',
            solo: [sharing.has(c.id) && 'compartida', !uses.has(c.id) && 'sin-uso'].filter((x) => x !== false),
          },
          cells: [
            <>
              {link(`admin/tarjetas/${encodeURIComponent(c.id)}`, c.id)}
              {c.last4 && <span className="text-[13px] text-subtle-foreground"> •••• {c.last4}</span>}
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
            <span className="whitespace-nowrap">
              {limit == null ? noLimit : money(limit)}
              {c.id in work.limits && <Sub>{t('fleet.limitBefore', { amount: c.limit == null ? noLimit : money(c.limit) })}</Sub>}
            </span>,
          ],
        }
      }),
    }),
    stations: (): Table => {
      const blocking = (siteId: string) => blockedBy(model, siteId, today).filter((f) => inFleet({ fleetId: f.id }))
      // With a fleet chosen, the stations of the cities where it buys.
      const cities = new Set(model.purchases.filter((p) => p.op.fleetId === fleet).map((p) => look.sites.get(p.op.siteId)?.city))
      const stations = data.sites.filter((s) => s.type !== 'tank' && (!fleet || cities.has(s.city) || blocking(s.id).length > 0))
      const fuels = [...new Set(stations.flatMap(fuelsOf))]
        .map((value) => ({ value, name: capital(word('fuel', value)), count: stations.filter((s) => fuelsOf(s).includes(value)).length }))
        .sort((a, b) => b.count - a.count)
      const options = [{ value: '', name: t('prices.all'), count: stations.length }, ...fuels]
      const fuel = fuels.length === 1 ? fuels[0].value : (fuels.find((f) => f.value === query.get('combustible'))?.value ?? '')
      const choice = { id: 'combustible', label: 'fleet.fuel', value: fuel, options: fuels.length > 1 ? options : [] }
      const filters = [{ id: 'ciudad', label: 'prices.city', name: (v: string) => v }, named('precio', 'filters.price'), named('estado', 'fleet.state')]
      const pumps = data.sites.filter((s) => s.type !== 'tank')
      // With a fleet chosen, only the stations where it can buy are compared.
      const allowed = pumps.filter((s) => !fleet || !blocking(s.id).length)
      const about = (s: (typeof stations)[number]) => ({
        id: s.id,
        open: () => go(`admin/estaciones/${encodeURIComponent(s.id)}`),
        search: [s.name, s.city],
      })
      const name = (s: (typeof stations)[number]) => (
        <>
          {link(`admin/estaciones/${encodeURIComponent(s.id)}`, s.name)}
          <Sub>{s.city}</Sub>
        </>
      )
      const state = (s: (typeof stations)[number]) => {
        const blocked = blocking(s.id)
        return blocked.length ? (
          <Badge tone="destructive" icon={Ban}>
            <span className="min-w-0 whitespace-normal max-md:wrap-anywhere">{t('fleet.blockedIn', { fleets: blocked.map((f) => f.name).join(', ') })}</span>
          </Badge>
        ) : (
          <Badge tone="success" icon={Check}>{t('fleet.allowed')}</Badge>
        )
      }
      const allowedTag = (s: (typeof stations)[number]) => (blocking(s.id).length ? 'bloqueada' : 'permitida')
      // Every fuel, one per column: what is paid for each one. The detail comes when one is chosen.
      if (!fuel) {
        const prices = fuels.map((f) => ({ ...f, all: comparePrices(pumps, f.value, today), open: comparePrices(allowed, f.value, today) }))
        return {
          columns: ['fleet.station', ...prices.map((f) => f.value), 'fleet.state'],
          names: Object.fromEntries(prices.map((f) => [f.value, f.name])),
          tips: { ...Object.fromEntries(prices.map((f) => [f.value, 'byFuel' as const])), 'fleet.state': 'stationState' },
          choice,
          filters,
          flags: [],
          rows: [...stations]
            .sort((a, b) => a.city.localeCompare(b.city) || a.name.localeCompare(b.name))
            .map((s) => {
              const states = prices.flatMap((f) => f.all.get(s.id)?.state ?? [])
              return {
                ...about(s),
                tags: { ciudad: s.city, precio: [...new Set(states.length ? states : ['none' as const])].map((x) => PRICE[x]), estado: allowedTag(s) },
                cells: [
                  name(s),
                  ...prices.map((f) => {
                    const price = f.all.get(s.id)
                    return price ? <ShortPrice price={price} place={f.open.get(s.id)?.place} city={s.city} /> : null
                  }),
                  state(s),
                ],
              }
            }),
        }
      }
      const all = comparePrices(pumps, fuel, today)
      const open = comparePrices(allowed, fuel, today)
      const pays = (s: (typeof stations)[number]) => all.get(s.id)?.pays ?? Infinity
      return {
        columns: ['fleet.station', 'prices.pays', 'prices.list', 'prices.savingName', 'prices.place', 'fleet.state'],
        tips: { 'prices.pays': 'pays', 'prices.list': 'listPrice', 'prices.savingName': 'saving', 'prices.place': 'compared', 'fleet.state': 'stationState' },
        choice,
        filters,
        flags: [],
        rows: stations
          // The ones without any fuel stay, so that it can be added to them.
          .filter((s) => all.has(s.id) || !s.prices.length)
          .sort((a, b) => a.city.localeCompare(b.city) || pays(a) - pays(b) || a.name.localeCompare(b.name))
          .map((s) => {
            const price = all.get(s.id)
            const compared = open.get(s.id)
            const missing = <span className="text-subtle-foreground">{t('prices.noFuel')}</span>
            return {
              ...about(s),
              cost: price?.pays,
              tags: { ciudad: s.city, precio: PRICE[price?.state ?? 'none'], estado: allowedTag(s) },
              cells: [
                name(s),
                price ? <Pays price={price} /> : missing,
                price?.list != null && <span className="whitespace-nowrap">{money(price.list)}</span>,
                price && <Saving price={price} />,
                compared ? <Place price={compared} city={s.city} /> : price && <span className="text-subtle-foreground">{t('prices.blocked')}</span>,
                state(s),
              ],
            }
          }),
      }
    },
  }
}
