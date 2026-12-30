import type { Model, Unsettled } from '../data/model'
import type { Site } from '../data/types'
import { inForceOn } from './assignments'
import { type Decision, decide, distanceKm, type Previous } from './decide'
import { canPay, type Reason, type Stage } from './exception'
import { actionOf, numericRule, policiesOn } from './policies'
import { priceOn } from './prices'
import type { Outcome } from './payment'

/** A request made in the app. The decision is stored with the values it was made with. */
export interface NewRequest {
  id: string
  at: string
  cardId: string
  vehicleId: string
  driverId: string
  siteId: string
  liters: number
  amount: number
  odometer: number | null
  fuel: string
  /** How it was made. Without it, with the form. */
  channel?: 'message' | 'voice'
  decision: Decision
  /** There is a distance rule, but no recent location to check it with */
  noLocation?: boolean
  /** The driver asked for an authorization */
  asked?: { reason: Reason; at: string }
  /** What the Admin answered. It's for this request only. */
  answer?: { granted: boolean; reason: Reason; at: string }
  /** The simulated charge, receipt and invoice, with which it becomes one more purchase */
  paid?: Unsettled
  /** What was simulated: everything in order, or a problem */
  outcome?: Outcome
  /** How it stood when the Admin read its notice, and when the notice popped up */
  seen?: Stage
  told?: Stage
  /** It was made without signal: when, and whether the driver paid before it was sent */
  offline?: { id: string; at: string; paid: boolean }
  /** The test case it was made for */
  test?: string
  /** The app made it on its own, because the test case needs it before */
  setup?: boolean
}

export type RequestForm = Omit<NewRequest, 'id' | 'at' | 'decision' | 'noLocation' | 'asked' | 'answer' | 'paid' | 'seen' | 'told' | 'offline' | 'test' | 'setup'>

export function submitRequest(
  model: Model,
  form: RequestForm,
  earlier: NewRequest[],
  limits: Record<string, number>,
  at = model.closing,
): NewRequest {
  const position = model.positions.lastKnown(form.vehicleId, at)
  const decision = decide(
    model.look,
    {
      at,
      cardId: form.cardId,
      siteId: form.siteId,
      amount: form.amount,
      request: { ...form, category: 'fuel' },
    },
    {
      limits,
      previous: knownPurchases(model, form.vehicleId, earlier, at),
      position,
    },
  )
  const fleetId = model.look.cards.get(form.cardId)?.fleetId ?? ''
  const rule = (name: string) => numericRule(model.look.data.policies, fleetId, name, at.slice(0, 10))?.value
  const minutes = position ? (Date.parse(at) - Date.parse(position.at)) / 6e4 : Infinity
  const noLocation = rule('max_station_distance_km') != null && (!position || minutes > (rule('max_signal_age_min') ?? Infinity))
  return { ...form, id: nextId(earlier), at, decision, noLocation }
}

/** How the id of a request starts. It tells it apart from the purchases of the files. */
export const NEW = 'NUEVO-'

/** One more than the highest: a test can be taken out of the middle. */
export const nextId = (requests: NewRequest[]) =>
  `${NEW}${Math.max(0, ...requests.map((r) => Number(r.id.slice(NEW.length)) || 0)) + 1}`

/** History first, then the requests of the demo that could be paid. A rejected one never became a purchase. */
export function knownPurchases(model: Model, vehicleId: string, earlier: NewRequest[], at = model.closing): Previous[] {
  return [
    ...model.log.before(vehicleId, at),
    ...earlier
      .filter((r) => r.vehicleId === vehicleId && canPay(r))
      .map((r) => ({ at: r.at, odometer: r.odometer, cancelled: false })),
  ]
}

export const lastOdometer = (model: Model, vehicleId: string, earlier: NewRequest[]) =>
  knownPurchases(model, vehicleId, earlier).findLast((p) => p.odometer != null)?.odometer ??
  model.look.vehicles.get(vehicleId)?.openingOdometer ??
  null

/** Who can sign in as Driver: anyone with an assignment on the closing day. */
export function drivers(model: Model) {
  const byId = new Map<string, { id: string; name: string; options: { cardId: string; vehicleId: string }[] }>()
  for (const a of model.data.assignments) {
    if (!model.look.cards.has(a.cardId) || !model.look.vehicles.has(a.vehicleId)) continue
    if (!inForceOn(a, model.closing.slice(0, 10))) continue
    const driver = byId.get(a.driverId) ?? { id: a.driverId, name: a.driverName, options: [] }
    if (!driver.options.some((o) => o.cardId === a.cardId && o.vehicleId === a.vehicleId)) {
      driver.options.push({ cardId: a.cardId, vehicleId: a.vehicleId })
    }
    byId.set(a.driverId, driver)
  }
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
}

/**
 * Stations that sell that fuel. First, those of the cities where the card was already used. If it's new, its fleet's.
 * Without any purchase yet, those of the cities where the vehicles of the fleet are.
 */
export function stationsFor(model: Model, cardId: string, fuel: string) {
  const selling = model.data.sites.filter((s) => s.type !== 'tank' && s.prices.some((p) => p.fuel === fuel))
  const fleetId = model.look.cards.get(cardId)?.fleetId
  const citiesOf = (test: (p: Model['purchases'][number]) => boolean) =>
    // Those paid in the demo don't count: the station offered would change after paying.
    new Set(model.purchases.filter((p) => !p.stage && test(p)).map((p) => model.look.sites.get(p.op.siteId)?.city))
  const inCities = (cities: Set<string | undefined>) => selling.filter((s) => cities.has(s.city))

  let near = inCities(citiesOf((p) => p.op.cardId === cardId))
  if (!near.length) near = inCities(citiesOf((p) => p.op.fleetId === fleetId))
  if (!near.length) near = inCities(citiesOfVehicles(model, fleetId, selling))
  return near.length ? { near, rest: selling.filter((s) => !near.includes(s)) } : { near: selling, rest: [] }
}

/** The city of the closest station to the last location of each vehicle of the fleet. */
function citiesOfVehicles(model: Model, fleetId: string | undefined, sites: Site[]) {
  const placed = sites.flatMap((s) => (s.lat != null && s.lon != null ? [{ city: s.city, lat: s.lat, lon: s.lon }] : []))
  const cities = new Set<string | undefined>()
  if (!placed.length) return cities
  for (const v of model.data.vehicles) {
    const at = v.fleetId === fleetId && model.positions.lastBefore(v.id, model.closing)
    if (!at) continue
    const away = (s: (typeof placed)[number]) => distanceKm(at.lat, at.lon, s.lat, s.lon)
    cities.add(placed.reduce((best, s) => (away(s) < away(best) ? s : best)).city)
  }
  return cities
}

/** The one shown already chosen: allowed, with a negotiated price if there is one, and the cheapest. */
export function usualStation(model: Model, cardId: string, fuel: string): Site | undefined {
  const today = model.closing.slice(0, 10)
  const blocked = blockedSites(model, cardId)
  const { near, rest } = stationsFor(model, cardId, fuel)
  const rank = (s: Site) => {
    const p = priceOn(s, fuel, today)
    return [Number(blocked.has(s.id)), Number(p?.agreed == null), p?.agreed ?? p?.list ?? Infinity]
  }
  const best = (list: Site[]) =>
    list.map((s) => ({ s, r: rank(s) })).sort((a, b) => a.r[0] - b.r[0] || a.r[1] - b.r[1] || (a.r[2] < b.r[2] ? -1 : a.r[2] > b.r[2] ? 1 : 0))[0]?.s
  return best(near) ?? best(rest)
}

/** Stations the fleet of the card doesn't allow today. */
export const blockedSites = (model: Model, cardId: string) =>
  new Set(
    policiesOn(model.data.policies, model.look.cards.get(cardId)?.fleetId ?? '', 'blocked_site', model.closing.slice(0, 10))
      .filter((p) => actionOf(p) === 'reject')
      .map((p) => p.value),
  )
