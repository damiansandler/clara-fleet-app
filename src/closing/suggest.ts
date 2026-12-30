import type { Operation } from '../data/operations'
import { time } from '../data/operations'
import type { Assignment } from '../data/types'
import { inForceOn, isValidAt } from '../rules/assignments'
import { distanceKm, type Lookup } from '../rules/decide'
import { takes } from '../rules/fuels'
import type { Positions } from '../rules/history'
import { fuelItems, fuelOf } from '../rules/prices'

/**
 * Which vehicle was probably filled when nobody said it: there was no request and the receipt has no known plate, or it was badly read.
 * It's an inference, with how sure it is. A person always confirms it: the app never does it by itself.
 */
export interface Suggestion {
  vehicleId: string
  driverId: string
  driverName: string
  why: 'gps' | 'ruled-out' | 'history'
  level: 'high' | 'medium'
  /** gps: how far from the station it was, and how long before the payment */
  meters?: number
  minutes?: number
  /** ruled-out: the other vehicles of the card, and what rules each one out */
  others?: { vehicleId: string; driverName: string; why: 'shift' | 'fuel' }[]
  /** history: how many of the requests paid with the card were for this vehicle */
  uses?: number
  /** history: another driver of the card filled up that same day with a different one */
  elsewhere?: { driverName: string; cardId: string; purchaseId: string }
}

/** A location counts if it is this close to the station and this recent */
const NEAR_KM = 0.5
const RECENT_MINUTES = 60
/** Fewer requests than these say nothing about who uses the card */
const ENOUGH_USES = 2

export function suggestVehicle(op: Operation, operations: Operation[], look: Lookup, positions: Positions): Suggestion | null {
  const day = op.at.slice(0, 10)
  const assigned = look.data.assignments.filter((a) => a.cardId === op.cardId && inForceOn(a, day) && look.vehicles.has(a.vehicleId))
  if (!assigned.length) return null
  const of = (a: Assignment) => ({ vehicleId: a.vehicleId, driverId: a.driverId, driverName: a.driverName })

  const site = look.sites.get(op.siteId)
  if (site?.lat != null && site.lon != null) {
    const near = assigned.flatMap((a) => {
      const position = positions.lastBefore(a.vehicleId, op.at)
      if (!position) return []
      const minutes = (time(op.at) - time(position.at)) / 6e4
      const km = distanceKm(position.lat, position.lon, site.lat!, site.lon!)
      return minutes <= RECENT_MINUTES && km <= NEAR_KM ? [{ a, minutes, km }] : []
    })
    if (new Set(near.map((n) => n.a.vehicleId)).size === 1) {
      const [{ a, minutes, km }] = near
      return { ...of(a), why: 'gps', level: 'high', meters: Math.round(km * 1000), minutes: Math.round(minutes) }
    }
  }

  const [line] = fuelItems(op)
  const ruledOut = (a: Assignment): 'shift' | 'fuel' | null => {
    if (!isValidAt(a, op.at)) return 'shift'
    const uses = look.vehicles.get(a.vehicleId)!.fuel
    return line && uses && !takes(uses, fuelOf(line.name, uses)) ? 'fuel' : null
  }
  const left = assigned.filter((a) => !ruledOut(a))
  const others = assigned.flatMap((a) => {
    const why = ruledOut(a)
    return why ? [{ vehicleId: a.vehicleId, driverName: a.driverName, why }] : []
  })
  if (left.length === 1 && others.length) return { ...of(left[0]), why: 'ruled-out', level: 'high', others }

  const requests = operations.filter((o) => o.cardId === op.cardId && o.request)
  const users = new Set(requests.map((o) => o.request!.vehicleId))
  const usual = left.find((a) => users.has(a.vehicleId))
  if (!usual || users.size > 1 || requests.length < ENOUGH_USES) return null
  const other = operations.find(
    (o) =>
      o.at.slice(0, 10) === day && o.cardId !== op.cardId &&
      left.some((a) => a.vehicleId !== usual.vehicleId && a.vehicleId === o.request?.vehicleId),
  )
  return {
    ...of(usual), why: 'history', level: 'medium', uses: requests.length,
    ...(other && {
      elsewhere: {
        driverName: left.find((a) => a.vehicleId === other.request!.vehicleId)!.driverName, cardId: other.cardId, purchaseId: other.id,
      },
    }),
  }
}
