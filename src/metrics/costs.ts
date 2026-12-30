import Papa from 'papaparse'
import type { Model } from '../data/model'
import { dayOf, netCharge, round2, time } from '../data/operations'
import { inForceOn, isValidAt } from '../rules/assignments'
import { inPeriod, type Period } from './spending'

export type CostKind = 'fuel' | 'shop' | 'toll'

/** One expense, with its date and where it comes from */
export interface Expense {
  /** The purchase, or the event of the workshop or the toll */
  id: string
  kind: CostKind
  at: string
  amount: number
  /** Null while nobody said which vehicle it was */
  vehicleId: string | null
  fleetId: string
  /** The app doubts which vehicle it was: it counts for the one that was requested */
  doubt: boolean
  /** The station, the kind of work or the toll plaza, as it comes in the files */
  detail: string
}

/** What was charged for fuel, workshop and tolls, from the oldest to the newest. What has no charge yet isn't here. */
export function expenses({ data, look, purchases }: Model): Expense[] {
  const fuel = purchases.flatMap((p): Expense[] => {
    const amount = netCharge(p.op)
    if (amount == null) return []
    const { vehicleId } = p.settled
    return [{
      id: p.op.id, kind: 'fuel', at: p.op.at, amount, vehicleId,
      // The expense belongs to the fleet of the vehicle. Without one, to the fleet of the card that paid.
      fleetId: (vehicleId && look.vehicles.get(vehicleId)?.fleetId) || p.op.fleetId,
      doubt: !!vehicleId && p.settled.open.includes('vehicle'), detail: p.op.siteId,
    }]
  })
  const other = data.events.flatMap((e): Expense[] => {
    if (e.type !== 'toll' && e.type !== 'maintenance') return []
    const shop = e.type === 'maintenance'
    const amount = round2(shop ? value(e.data.parts_brl) + value(e.data.labor_brl) : value(e.data.amount_brl))
    if (!amount) return []
    return [{
      id: e.id, kind: shop ? 'shop' : 'toll', at: e.occurredAt, amount, vehicleId: e.vehicleId || null,
      fleetId: look.vehicles.get(e.vehicleId)?.fleetId ?? e.fleetId, doubt: false,
      detail: String((shop ? e.data.kind : e.data.plaza) ?? ''),
    }]
  })
  return [...fuel, ...other].sort((a, b) => time(a.at) - time(b.at))
}

const value = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : 0)

export type Cost = Record<CostKind | 'total', number>

export function costOf(list: Expense[]): Cost {
  const of = (kind: CostKind) => round2(list.reduce((s, x) => s + (x.kind === kind ? x.amount : 0), 0))
  const [fuel, shop, toll] = [of('fuel'), of('shop'), of('toll')]
  return { fuel, shop, toll, total: round2(fuel + shop + toll) }
}

export const byVehicle = (list: Expense[]) => {
  const groups = new Map<string, Expense[]>()
  for (const x of list) if (x.vehicleId) groups.set(x.vehicleId, [...(groups.get(x.vehicleId) ?? []), x])
  return groups
}

export const chosen = (list: Expense[], period: Period, fleetId = '') =>
  list.filter((x) => inPeriod(x.at, period) && (!fleetId || x.fleetId === fleetId))

/**
 * The fuel a driver asked for and, apart, the workshop and tolls of the vehicle they had assigned that day.
 * The files don't say who was driving then, so the second part isn't added to the first.
 */
export function driverCost(model: Model, driverId: string): { fuel: number; vehicle: Expense[] } {
  const own = model.data.assignments.filter((a) => a.driverId === driverId)
  const fuel = model.purchases.reduce((s, p) => s + (p.op.request?.driverId === driverId ? (netCharge(p.op) ?? 0) : 0), 0)
  return {
    fuel: round2(fuel),
    vehicle: expenses(model).filter((x) => x.kind !== 'fuel' && own.some((a) => a.vehicleId === x.vehicleId && isValidAt(a, x.at))),
  }
}

/** Liters each vehicle took from the company's own tanks. The files don't say what that fuel cost. */
export function ownTankLiters(model: Model, period: Period): Map<string, number> {
  const liters = new Map<string, number>()
  for (const e of model.data.events) {
    if (e.type !== 'tank_dispense' || !e.vehicleId || !inPeriod(e.occurredAt, period)) continue
    liters.set(e.vehicleId, round2((liters.get(e.vehicleId) ?? 0) + value(e.data.liters)))
  }
  return liters
}

export const COST_COLUMNS = ['plate', 'vehicle', 'driver', 'fleet', 'costCenter', 'fuel', 'shop', 'toll', 'total', 'tank'] as const
export type CostColumn = (typeof COST_COLUMNS)[number]
export const COST_NUMBERS: CostColumn[] = ['fuel', 'shop', 'toll', 'total', 'tank']

export interface CostRow extends Cost {
  /** Null for what has no vehicle yet */
  vehicleId: string | null
  plate: string
  vehicle: string
  /** Who has it assigned on the last day */
  driver: string
  fleet: string
  costCenter: string
  tank: number | null
}

/** One row per vehicle with expenses or fuel from an own tank, from the most expensive. What has no vehicle goes last. */
export function costRows(model: Model, period: Period, fleetId = ''): CostRow[] {
  const list = chosen(expenses(model), period, fleetId)
  const groups = byVehicle(list)
  const tank = ownTankLiters(model, period)
  const fleets = new Map(model.data.fleets.map((f) => [f.id, f]))
  const day = dayOf(period.to < model.period.to ? period.to : model.period.to)
  // A vehicle that is in the expenses and not in the list of vehicles keeps its code.
  const ids = new Set([...groups.keys(), ...tank.keys()])
  const rows = [...ids].flatMap((id): CostRow[] => {
    const v = model.look.vehicles.get(id)
    const own = groups.get(id) ?? []
    const fleet = v?.fleetId ?? own[0]?.fleetId ?? ''
    if (fleetId && fleet !== fleetId) return []
    const drivers = model.data.assignments.filter((a) => a.vehicleId === id && inForceOn(a, day)).map((a) => a.driverName)
    return [{
      vehicleId: id, plate: v?.plate ?? id, vehicle: v?.model ?? '', driver: [...new Set(drivers)].join(', '),
      fleet: fleets.get(fleet)?.name ?? fleet, costCenter: fleets.get(fleet)?.costCenter ?? '',
      ...costOf(own), tank: tank.get(id) ?? null,
    }]
  })
  rows.sort((a, b) => b.total - a.total || a.plate.localeCompare(b.plate))
  const rest = list.filter((x) => !x.vehicleId)
  if (rest.length) {
    rows.push({ vehicleId: null, plate: '', vehicle: '', driver: '', fleet: fleets.get(fleetId)?.name ?? '', costCenter: '', ...costOf(rest), tank: null })
  }
  return rows
}

/** `none` is how the row without a vehicle is called. Amounts use a dot, like the files. */
export function costsCsv(rows: CostRow[], words: { column: (c: CostColumn) => string; none: string }): string {
  const safe = (v: string | number | null) => (typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : (v ?? ''))
  return Papa.unparse(
    [COST_COLUMNS.map(words.column), ...rows.map((r) => COST_COLUMNS.map((c) => safe(c === 'plate' && !r.vehicleId ? words.none : r[c])))],
    { newline: '\r\n' },
  )
}
