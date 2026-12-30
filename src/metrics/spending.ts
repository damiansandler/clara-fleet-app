import { type Operation, dayOf, netCharge, round2 } from '../data/operations'
import type { Dataset } from '../data/types'
import { fuelItems, fuelOf } from '../rules/prices'

export interface Period {
  from: string
  to: string
}

export const inPeriod = (at: string, p: Period) => dayOf(at) >= p.from && dayOf(at) <= p.to

/** How the chart groups the days: a year of bars, one per day, can't be read. */
export type Step = 'day' | 'week' | 'month'

export interface Spending {
  /** Charges plus adjustments */
  total: number
  charged: number
  /** Purchases of the period, charged or not */
  purchases: number
  shop: number
  prices: { fuel: string; perLiter: number; purchases: number }[]
  pricedPurchases: number
  vehiclesWithPurchases: number
  vehiclesInUse: number
  yardVehicles: number
  step: Step
  /** The chart's bars. A week starts on Monday, and the first and last ones may be cut by the dates chosen. */
  overTime: (Period & { amount: number; accumulated: number })[]
  byFleet: Slice[]
  byVehicle: Slice[]
  /** Spending with no known vehicle */
  noVehicle: number
}

export interface Slice {
  id: string
  amount: number
  purchases: number
  share: number
}

/** Everything the Summary shows, for a period and, if chosen, one fleet. The fleet is the card's. */
export function spending(
  data: Dataset,
  operations: Operation[],
  /** The vehicle each purchase goes to, if known */
  vehicleOf: Map<string, string | null>,
  period: Period,
  fleetId = '',
  /** The dates of the files. The chart doesn't draw what is outside them. */
  dates = period,
): Spending {
  const all = operations.filter((op) => inPeriod(op.at, period) && (!fleetId || op.fleetId === fleetId))
  const charged = all.flatMap((op) => {
    const amount = netCharge(op)
    return amount == null ? [] : [{ op, amount, vehicleId: vehicleOf.get(op.id) ?? '' }]
  })
  const total = round2(charged.reduce((s, c) => s + c.amount, 0))

  const fuels = new Map<string, { amount: number; liters: number; ops: Set<string> }>()
  const priced = new Set<string>()
  let shop = 0
  for (const { op } of charged) {
    for (const item of op.receipt?.items ?? []) if (item.category && item.category !== 'fuel') shop += item.amount
    for (const item of fuelItems(op)) {
      const fuel = fuelOf(item.name, op.request?.fuel ?? '')
      const f = fuels.get(fuel) ?? { amount: 0, liters: 0, ops: new Set() }
      f.amount += item.amount
      f.liters += item.liters
      f.ops.add(op.id)
      priced.add(op.id)
      fuels.set(fuel, f)
    }
  }

  const withPurchases = new Set(charged.map((c) => c.vehicleId).filter(Boolean))
  const yard = yardVehicles(data)
  const inUse = new Set(withPurchases)
  for (const v of data.vehicles) {
    if (fleetId && v.fleetId !== fleetId) continue
    const gone = v.retiredOn ? v.retiredOn.slice(0, 10) <= period.from : v.status === 'retired'
    if (!yard.has(v.id) && !gone) inUse.add(v.id)
  }

  const days = new Map<string, number>()
  for (const { op, amount } of charged) days.set(dayOf(op.at), (days.get(dayOf(op.at)) ?? 0) + amount)
  let accumulated = 0
  const seen = { from: max(period.from, dates.from), to: min(period.to, dates.to) }
  const step = stepOf(seen)
  const overTime: Spending['overTime'] = []
  for (const { from, to } of steps(seen, step)) {
    const amount = round2(daysBetween({ from, to }).reduce((s, day) => s + (days.get(day) ?? 0), 0))
    accumulated = round2(accumulated + amount)
    overTime.push({ from, to, amount, accumulated })
  }

  return {
    total,
    charged: charged.length,
    purchases: all.length,
    shop: round2(shop),
    prices: [...fuels]
      .map(([fuel, f]) => ({ fuel, perLiter: f.amount / f.liters, purchases: f.ops.size }))
      .sort((a, b) => b.purchases - a.purchases),
    pricedPurchases: priced.size,
    vehiclesWithPurchases: withPurchases.size,
    vehiclesInUse: inUse.size,
    yardVehicles: [...yard].filter((id) => !fleetId || data.vehicles.some((v) => v.id === id && v.fleetId === fleetId))
      .length,
    step,
    overTime,
    byFleet: slices(charged.map((c) => [c.op.fleetId, c.amount]), total),
    byVehicle: slices(charged.filter((c) => c.vehicleId).map((c) => [c.vehicleId, c.amount]), total),
    noVehicle: round2(charged.filter((c) => !c.vehicleId).reduce((s, c) => s + c.amount, 0)),
  }
}

/** Vehicles that only use the company's own tank: they never had a card. */
export function yardVehicles(data: Dataset): Set<string> {
  const withCard = new Set(data.assignments.map((a) => a.vehicleId))
  return new Set(
    data.events
      .filter((e) => e.type === 'tank_dispense' && e.vehicleId && !withCard.has(e.vehicleId))
      .map((e) => e.vehicleId),
  )
}

function slices(entries: [string, number][], total: number): Slice[] {
  const map = new Map<string, Slice>()
  for (const [id, amount] of entries) {
    const s = map.get(id) ?? { id, amount: 0, purchases: 0, share: 0 }
    s.amount += amount
    s.purchases++
    map.set(id, s)
  }
  return [...map.values()]
    .map((s) => ({ ...s, amount: round2(s.amount), share: total ? s.amount / total : 0 }))
    .sort((a, b) => b.amount - a.amount || a.id.localeCompare(b.id))
}

const max = (a: string, b: string) => (a > b ? a : b)
const min = (a: string, b: string) => (a < b ? a : b)

/** Up to two months, by day. Up to six, by week. More than that, by month. */
export function stepOf(period: Period): Step {
  const days = (Date.parse(period.to) - Date.parse(period.from)) / 864e5 + 1
  return days <= 62 ? 'day' : days <= 184 ? 'week' : 'month'
}

/** The days of a period in groups, without leaving out the empty ones. */
export function steps(period: Period, step: Step): Period[] {
  const out: Period[] = []
  for (const day of daysBetween(period)) {
    const starts = step === 'day' || (step === 'week' ? new Date(day).getUTCDay() === 1 : day.endsWith('-01'))
    if (starts || !out.length) out.push({ from: day, to: day })
    else out[out.length - 1].to = day
  }
  return out
}

export function daysBetween({ from, to }: Period): string[] {
  const out: string[] = []
  for (let t = Date.parse(from); t <= Date.parse(to); t += 864e5) out.push(new Date(t).toISOString().slice(0, 10))
  return out
}
