import type { Model, Purchase } from '../data/model'
import { time } from '../data/operations'
import { distanceKm } from '../rules/decide'
import { evidenceOf } from '../rules/evidence'
import type { NewRequest } from '../rules/new-request'

export type TrackAlert = 'far' | 'goesBack' | 'over'

/** Where a vehicle was last seen, what its odometer says and which of its fill-ups had something to look at. */
export interface Track {
  odometer: { value: number; at: string; id: string } | null
  /** Null `km` if the last odometer is lower than the first one */
  driven: { km: number | null; from: number; opening: boolean } | null
  place: { at: string; near: { name: string; city: string; km: number } | null } | null
  alerts: { purchase: Purchase; what: TrackAlert[] }[]
}

export function trackOf(model: Model, vehicleId: string, purchases: Purchase[], requests: NewRequest[] = []): Track {
  const read = purchases
    .filter((p) => p.op.request?.vehicleId === vehicleId && p.op.request.odometer != null)
    .map((p) => ({ value: p.op.request!.odometer!, at: p.op.at, id: p.op.id }))
    .sort((a, b) => time(a.at) - time(b.at))
  const last = read.at(-1) ?? null
  const opening = model.look.vehicles.get(vehicleId)?.openingOdometer || null
  const from = opening ?? (read.length > 1 ? read[0].value : null)
  return {
    odometer: last,
    driven: last && from != null ? { km: last.value >= from ? last.value - from : null, from, opening: opening != null } : null,
    place: place(model, vehicleId),
    alerts: purchases.flatMap((purchase) => {
      const { distance, odometer, price } = evidenceOf(model, purchase, requests)
      const what: TrackAlert[] = []
      if ('state' in distance && distance.state === 'far') what.push('far')
      if ('state' in odometer && odometer.state === 'back') what.push('goesBack')
      if ('state' in price && price.state === 'over') what.push('over')
      return what.length ? [{ purchase, what }] : []
    }),
  }
}

/** The files bring coordinates, not addresses: the closest station gives it a name. */
function place(model: Model, vehicleId: string): Track['place'] {
  const position = model.positions.lastBefore(vehicleId, model.closing)
  if (!position) return null
  let near: { name: string; city: string; km: number } | null = null
  for (const s of model.data.sites) {
    if (s.lat == null || s.lon == null) continue
    const km = distanceKm(position.lat, position.lon, s.lat, s.lon)
    if (!near || km < near.km) near = { name: s.name, city: s.city, km }
  }
  return { at: position.at, near }
}
