import { dayOf, time } from '../data/operations'
import type { Model } from '../data/model'
import type { FindingCode } from './decide'
import { EXCEPTIONS } from './exception'
import { fuelsFor } from './fuels'
import { drivers, lastOdometer, type NewRequest, type RequestForm, stationsFor, submitRequest } from './new-request'
import { numericRule } from './policies'
import { priceOn } from './prices'

/** In the order they are offered: approved, rejected with a way out, rejected without exception, without signal. */
export const CASES = [
  'approved', 'odometer', 'expired-price',
  'card-limit', 'blocked-site', 'fillups-per-day',
  'tank-liters', 'card-blocked', 'vehicle-retired',
  'no-signal',
] as const
export type CaseCode = (typeof CASES)[number]
export type CaseGroup = 'approved' | 'exception' | 'never' | 'offline'

export interface Earlier {
  form: RequestForm
  at: string
}

export interface DemoCase {
  code: CaseCode
  form: RequestForm
  driverName: string
  /** Fill-ups the case needs before it, from the same day. The app requests them first. */
  earlier: Earlier[]
}

export const groupOf = (code: CaseCode): CaseGroup =>
  code === 'no-signal'
    ? 'offline'
    : code === 'approved' || code === 'odometer' || code === 'expired-price'
      ? 'approved'
      : EXCEPTIONS.includes(code)
        ? 'exception'
        : 'never'

/** Whether the rules reject it. Without signal, the phone checks an ordinary request. */
export const isRejected = (code: CaseCode) => ['exception', 'never'].includes(groupOf(code))

/** Those that few drivers can show choose first, so that each case gets a different one. */
const RAREST_FIRST: CaseCode[] = [
  'card-blocked', 'vehicle-retired', 'fillups-per-day', 'odometer', 'expired-price',
  'card-limit', 'blocked-site', 'tank-liters', 'approved', 'no-signal',
]

/**
 * Looks in the loaded data for one example of each answer, trying requests against the real rules.
 * Nothing about the case is written here: with other data it finds other examples, or none.
 * Each one shows a single problem and has its own driver, vehicle and card, so they don't get in each other's way.
 */
export function findDemoCases(model: Model): DemoCase[] {
  const cases = assign(model, RAREST_FIRST)
  if (cases.some((c) => c.code === 'approved')) return cases
  // With very few drivers, the ordinary request matters more than a rare case.
  const other = assign(model, ['approved', ...RAREST_FIRST.filter((c) => c !== 'approved')])
  return other.some((c) => c.code === 'approved') ? other : cases
}

function assign(model: Model, order: CaseCode[]): DemoCase[] {
  const found = new Map<CaseCode, DemoCase>()
  const taken = new Set<string>()
  // Someone with a single vehicle has nothing to choose, so the case is easier to read.
  const people = drivers(model).sort((a, b) => a.options.length - b.options.length)

  const look = (code: CaseCode): DemoCase | null => {
    for (const driver of people) {
      for (const option of driver.options) {
        if ([driver.id, option.cardId, option.vehicleId].some((id) => taken.has(id))) continue
        for (const { form, earlier } of tries(model, code, { ...option, driverId: driver.id })) {
          if (shows(model, code, form, earlier)) return { code, form, earlier, driverName: driver.name }
        }
      }
    }
    return null
  }

  for (const code of order) {
    const one = look(code)
    if (!one) continue
    found.set(code, one)
    for (const id of [one.form.driverId, one.form.cardId, one.form.vehicleId]) taken.add(id)
  }
  return CASES.flatMap((c) => found.get(c) ?? [])
}

function* tries(model: Model, code: CaseCode, who: Pick<RequestForm, 'cardId' | 'vehicleId' | 'driverId'>) {
  const vehicle = model.look.vehicles.get(who.vehicleId)!
  const fleetId = model.look.cards.get(who.cardId)!.fleetId
  const today = dayOf(model.closing)
  const rule = (name: string) => numericRule(model.data.policies, fleetId, name, today)?.value
  const tank = vehicle.tankLiters ?? 50
  const last = lastOdometer(model, vehicle.id, [])
  // Half a tank for the ordinary request, almost full for the limit, and too much for the tank.
  const part = code === 'tank-liters' ? 1.2 : code === 'card-limit' ? 0.95 : 0.5
  const perDay = rule('max_fillups_per_day')
  // Without earlier purchases there is no odometer to compare with, so the app makes one first.
  const before = code === 'fillups-per-day' ? (perDay == null ? [] : [perDay]) : code === 'odometer' ? [0, 1] : [0]

  const offers = fuelsFor(vehicle.fuel).flatMap((fuel) => stationsFor(model, who.cardId, fuel).near.map((site) => ({ site, fuel })))
  for (const { site, fuel } of offers) {
    const price = priceOn(site, fuel, today)
    const perLiter = price?.agreed ?? price?.list
    if (!perLiter || (code === 'expired-price') !== !!price?.expiredOn) continue
    const make = (share: number, trip: number): RequestForm => {
      const liters = Math.round(tank * share)
      return {
        ...who,
        siteId: site.id,
        liters,
        amount: Math.round(liters * perLiter * 100) / 100,
        odometer: last == null ? null : Math.round(last + trip * tank * 0.5 * (vehicle.expectedKmPerL ?? 5)),
        fuel,
      }
    }
    for (const count of before) {
      const times = earlierTimes(model.closing, count, rule('min_hours_between_fillups') ?? 1)
      if (!times) continue
      const earlier = times.map((at, i) => ({ at, form: make(0.5, i + 1) }))
      const form = make(part, code === 'odometer' ? count - 1 : part / 0.5 + count)
      yield { form, earlier }
    }
  }
}

/** Whether the request, and the ones it needs before, get exactly the answer of the case and nothing else. */
function shows(model: Model, code: CaseCode, form: RequestForm, earlier: Earlier[]) {
  const { made, request } = runCase(model, { form, earlier }, [], {})
  if (made.some((r) => r.decision.findings.length)) return false
  const { findings } = request.decision
  if (code === 'approved' || code === 'expired-price' || code === 'no-signal') return findings.length === 0
  return findings.length === 1 && findings[0].code === (code as FindingCode)
}

/** Makes the request of a case, after the ones it needs. */
export function runCase(
  model: Model,
  { form, earlier }: Pick<DemoCase, 'form' | 'earlier'>,
  requests: NewRequest[],
  limits: Record<string, number>,
) {
  const made: NewRequest[] = []
  for (const e of earlier) made.push(submitRequest(model, e.form, [...requests, ...made], limits, e.at))
  return { made, request: submitRequest(model, form, [...requests, ...made], limits) }
}

/** Moments earlier that same day, with the hours between fill-ups the rule asks for. Null if they don't fit. */
function earlierTimes(closing: string, count: number, hours: number) {
  const zone = closing.match(/(Z|[+-]\d\d:?\d\d)$/)?.[0] ?? ''
  const local = (at: number) => new Date(Date.parse(`${closing.slice(0, 19)}Z`) - at * 36e5).toISOString().slice(0, 19) + zone
  const times = Array.from({ length: count }, (_, i) => local((count - i) * hours))
  return times.every((at) => dayOf(at) === dayOf(closing) && time(at) < time(closing)) ? times : null
}
