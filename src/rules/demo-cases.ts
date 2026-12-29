import type { Model } from '../data/model'
import { drivers, lastOdometer, type RequestForm, stationsFor, submitRequest } from './new-request'
import { priceOn } from './prices'

export const CASES = ['approved', 'card-limit', 'tank-liters', 'blocked-site', 'vehicle-retired', 'card-blocked'] as const
export interface DemoCase {
  code: (typeof CASES)[number]
  form: RequestForm
  driverName: string
}

/**
 * Looks in the loaded data for one example of each answer, trying requests against the real rules.
 * Nothing about the case is written here: with other data it finds other examples, or none.
 */
export function findDemoCases(model: Model): DemoCase[] {
  const found = new Map<DemoCase['code'], DemoCase>()
  for (const driver of drivers(model)) {
    for (const option of driver.options) {
      const vehicle = model.look.vehicles.get(option.vehicleId)!
      const tank = vehicle.tankLiters ?? 50
      const last = lastOdometer(model, vehicle.id, [])
      for (const site of stationsFor(model, option.cardId, vehicle.fuel).near) {
        const price = priceOn(site, vehicle.fuel, model.closing.slice(0, 10))
        const perLiter = price?.agreed ?? price?.list
        if (!perLiter) continue
        // Half a tank for the ordinary request, almost full for the limit, and too much for the tank.
        for (const part of [0.5, 0.95, 1.2]) {
          const liters = Math.round(tank * part)
          const form: RequestForm = {
            ...option,
            driverId: driver.id,
            siteId: site.id,
            liters,
            amount: Math.round(liters * perLiter * 100) / 100,
            odometer: last == null ? null : Math.round(last + liters * (vehicle.expectedKmPerL ?? 5)),
            fuel: vehicle.fuel,
          }
          const { outcome, findings } = submitRequest(model, form, [], {}).decision
          const reasons = findings.filter((f) => f.action === 'reject')
          const code = outcome === 'approved' ? 'approved' : reasons.length === 1 ? reasons[0].code : null
          const known = CASES.find((c) => c === code)
          if (known && !found.has(known)) found.set(known, { code: known, form, driverName: driver.name })
        }
      }
      if (found.size === CASES.length) break
    }
  }
  return CASES.flatMap((c) => found.get(c) ?? [])
}
