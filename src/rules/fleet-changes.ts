import { dayOf } from '../data/operations'
import type { Assignment, Card, Dataset, FuelPrice, Site, Vehicle } from '../data/types'
import type { Reason } from './exception'

/** What the Admin changed about the vehicles, the cards and the stations. The files are never modified. */
export interface FleetChanges {
  vehicles: Record<string, VehicleChange>
  cards: Record<string, CardChange>
  /** The changes of each station: one per fuel at most */
  stations: Record<string, PriceChange[]>
}

export interface VehicleChange {
  /** First day out of service. Null puts it back in use. */
  retiredOn: string | null
  reason: Reason
  at: string
  /** The purchase whose answer made the change */
  from?: string
}

export interface CardChange {
  blocked: boolean
  reason: Reason
  at: string
}

export type PriceChange =
  /** A negotiated price from one day on, up to another one if it ends */
  | { fuel: string; agreed: number; from: string; to: string | null }
  /** The station no longer sells that fuel to the company */
  | { fuel: string; removed: true }

export const noFleetChanges = (): FleetChanges => ({ vehicles: {}, cards: {}, stations: {} })

export const vehicleWith = (v: Vehicle, c: VehicleChange | undefined): Vehicle =>
  c ? { ...v, status: c.retiredOn ? 'retired' : 'active', retiredOn: c.retiredOn } : v

export const cardWith = (card: Card, c: CardChange | undefined): Card =>
  c ? { ...card, status: c.blocked ? 'blocked' : 'active', blockedAt: c.blocked ? c.at : null } : card

const dayBefore = (day: string) => new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10)

/** The new price applies from the day it was chosen for. Until then, the one there was. */
export function pricesWith(prices: FuelPrice[], changes: PriceChange[] = []): FuelPrice[] {
  let result = prices
  for (const c of changes) {
    if ('removed' in c) {
      result = result.filter((p) => p.fuel !== c.fuel)
      continue
    }
    const list = result.find((p) => p.fuel === c.fuel)?.list ?? null
    const before = result
      .filter((p) => p.fuel !== c.fuel || p.agreed == null || !p.agreedFrom || p.agreedFrom.slice(0, 10) < c.from)
      .map((p) =>
        p.fuel === c.fuel && p.agreed != null && (!p.agreedTo || p.agreedTo.slice(0, 10) >= c.from)
          ? { ...p, agreedTo: dayBefore(c.from) }
          : p,
      )
    result = [...before, { fuel: c.fuel, list, agreed: c.agreed, agreedFrom: c.from, agreedTo: c.to }]
  }
  return result
}

export const stationWith = (s: Site, changes: PriceChange[] | undefined): Site =>
  changes?.length ? { ...s, prices: pricesWith(s.prices, changes) } : s

/** A change replaces the one that fuel had. */
export const withPrice = (changes: PriceChange[] = [], next: PriceChange) => [...changes.filter((c) => c.fuel !== next.fuel), next]

export const hasFleetChanges = (c: FleetChanges) => [c.vehicles, c.cards, c.stations].some((x) => Object.keys(x).length > 0)

/** The data with the changes on top, for the requests made from now on. */
export function applyFleetChanges(data: Dataset, c: FleetChanges, assignments: Assignment[]): Dataset {
  if (!hasFleetChanges(c) && !assignments.length) return data
  return {
    ...data,
    vehicles: data.vehicles.map((v) => vehicleWith(v, c.vehicles[v.id])),
    cards: data.cards.map((x) => cardWith(x, c.cards[x.id])),
    sites: data.sites.map((s) => stationWith(s, c.stations[s.id])),
    assignments: [...data.assignments, ...assignments],
  }
}

/** A card assigned to one more driver, because of what the Admin answered about a purchase. It starts on the closing day. */
export const newAssignment = (
  x: { cardId: string; vehicleId: string; driverId: string; driverName: string; purchaseId: string },
  at: string,
): Assignment => ({
  id: `app-${x.purchaseId}`, cardId: x.cardId, vehicleId: x.vehicleId, driverId: x.driverId, driverName: x.driverName,
  shift: 'any', validFrom: dayOf(at), validTo: null,
})
