import type { Model, Purchase } from '../data/model'
import { dayOf, netCharge, round2, time } from '../data/operations'
import { distanceKm } from './decide'
import { knownPurchases, NEW, type NewRequest } from './new-request'
import { numericRule } from './policies'
import { fuelItems, fuelOf, priceOn } from './prices'

/** Where the vehicle was, what its odometer said and what was paid per liter: always, not only when something is wrong. */
export interface Evidence {
  distance:
    | { km: number; signalAt: string; minutes: number; limit: number | null; maxAge: number | null; state: 'near' | 'far' | 'old' | 'no-rule' }
    /** No vehicle known, no signal received before the payment, or a station without coordinates */
    | { missing: 'vehicle' | 'signal' | 'station' }
  odometer:
    | { value: number; before: { value: number; at: string | null } | null; km: number | null; state: 'forward' | 'back' | 'first' }
    | { missing: 'request' | 'value' }
  price:
    | {
        /** Per liter. Until the receipt arrives, what was asked for divided by its liters. If the charge and the receipt differ, what was charged. */
        paid: number
        from: 'receipt' | 'request' | 'charge'
        agreed: number | null
        list: number | null
        expiredOn: string | null
        state: 'same' | 'over' | 'under' | 'none'
        /** What it adds up to, over or under the negotiated price */
        extra: number
      }
    | { missing: 'liters' }
}

interface Fill {
  id: string
  at: string
  siteId: string
  fleetId: string
  vehicleId: string | null
  fuel: string
  /** Null when there was no request */
  asked: { liters: number; amount: number; odometer: number | null } | null
  receipt: Purchase['op']['receipt']
  /** With its adjustments */
  charged: number | null
}

export const evidenceOf = (model: Model, { op, settled }: Purchase, requests: NewRequest[] = []) =>
  evidence(model, {
    id: op.id, at: op.authorization?.at ?? op.at, siteId: op.siteId, fleetId: op.fleetId, vehicleId: settled.vehicleId,
    fuel: op.request?.fuel ?? '', asked: op.request, receipt: op.receipt, charged: netCharge(op),
  }, requests)

export const evidenceOfRequest = (model: Model, r: NewRequest, requests: NewRequest[]) =>
  evidence(model, {
    id: r.id, at: r.at, siteId: r.siteId, fleetId: model.look.cards.get(r.cardId)?.fleetId ?? '', vehicleId: r.vehicleId,
    fuel: r.fuel, asked: r, receipt: null, charged: null,
  }, requests)

function evidence(model: Model, x: Fill, requests: NewRequest[]): Evidence {
  return { distance: distance(model, x), odometer: odometer(model, x, requests), price: price(model, x) }
}

function distance(model: Model, x: Fill): Evidence['distance'] {
  if (!x.vehicleId) return { missing: 'vehicle' }
  // With a request, the location the app had when it decided. Without one, the last one before paying.
  const position = x.asked ? model.positions.lastKnown(x.vehicleId, x.at) : model.positions.lastBefore(x.vehicleId, x.at)
  if (!position) return { missing: 'signal' }
  const site = model.look.sites.get(x.siteId)
  if (site?.lat == null || site.lon == null) return { missing: 'station' }
  const rule = (name: string) => numericRule(model.data.policies, x.fleetId, name, dayOf(x.at))?.value ?? null
  const [limit, maxAge] = [rule('max_station_distance_km'), rule('max_signal_age_min')]
  const km = distanceKm(position.lat, position.lon, site.lat, site.lon)
  const minutes = (time(x.at) - time(position.at)) / 6e4
  const state = maxAge != null && minutes > maxAge ? 'old' : limit == null ? 'no-rule' : km > limit ? 'far' : 'near'
  return { km, signalAt: position.at, minutes, limit, maxAge, state }
}

function odometer(model: Model, x: Fill, requests: NewRequest[]): Evidence['odometer'] {
  if (!x.asked) return { missing: 'request' }
  const value = x.asked.odometer
  if (value == null) return { missing: 'value' }
  const made = requests.findIndex((r) => r.id === x.id)
  const earlier = x.id.startsWith(NEW) && made >= 0 ? requests.slice(0, made) : []
  const known = x.vehicleId
    ? x.id.startsWith(NEW) ? knownPurchases(model, x.vehicleId, earlier, x.at) : model.log.before(x.vehicleId, x.at, x.id)
    : []
  const last = known.findLast((p) => p.odometer != null)
  if (!last) {
    const opening = (x.vehicleId && model.look.vehicles.get(x.vehicleId)?.openingOdometer) ?? null
    return { value, before: opening ? { value: opening, at: null } : null, km: opening && value >= opening ? value - opening : null, state: 'first' }
  }
  const before = { value: last.odometer!, at: last.at }
  return { value, before, km: value >= before.value ? value - before.value : null, state: value < before.value ? 'back' : 'forward' }
}

function price(model: Model, x: Fill): Evidence['price'] {
  const lines = x.receipt ? fuelItems({ receipt: x.receipt } as Purchase['op']) : []
  const [liters, documented] = lines.length
    ? [lines.reduce((s, i) => s + i.liters, 0), lines.reduce((s, i) => s + i.amount, 0)]
    : [x.asked?.liters ?? 0, x.asked?.amount ?? 0]
  if (!liters) return { missing: 'liters' }
  // The receipt says one amount and the card was charged another: what was paid is the charge, without what isn't fuel.
  const over = lines.length && x.charged != null ? round2(x.charged - x.receipt!.amount) : 0
  const amount = documented + over > 0 ? documented + over : documented
  const from = !lines.length ? 'request' : amount === documented ? 'receipt' : 'charge'
  const site = model.look.sites.get(x.siteId)
  const fuel = lines.length ? fuelOf(lines[0].name, x.fuel) : x.fuel
  const at = site && priceOn(site, fuel, dayOf(x.at))
  const agreed = at?.agreed ?? null
  const paid = amount / liters
  const gap = agreed == null ? 0 : paid - agreed
  return {
    paid, from, agreed, list: at?.list ?? null, expiredOn: at?.expiredOn ?? null,
    // Half a cent of margin: the unit price comes from dividing rounded amounts.
    state: agreed == null ? 'none' : gap > 0.005 ? 'over' : gap < -0.005 ? 'under' : 'same',
    extra: Math.abs(gap) > 0.005 ? round2(gap * liters) : 0,
  }
}
