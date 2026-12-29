import type { Model } from '../data/model'
import { inForceOn } from './assignments'
import { type Decision, decide, type Previous } from './decide'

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
  decision: Decision
}

export type RequestForm = Omit<NewRequest, 'id' | 'at' | 'decision'>

export function submitRequest(
  model: Model,
  form: RequestForm,
  earlier: NewRequest[],
  limits: Record<string, number>,
): NewRequest {
  const at = model.closing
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
      previous: knownPurchases(model, form.vehicleId, earlier),
      position: model.positions.lastKnown(form.vehicleId, at),
    },
  )
  return { ...form, id: `${NEW}${earlier.length + 1}`, at, decision }
}

const NEW = 'NUEVO-'

/** History first, then the approved requests of the demo. A rejected request never became a purchase. */
function knownPurchases(model: Model, vehicleId: string, earlier: NewRequest[]): Previous[] {
  return [
    ...model.log.before(vehicleId, model.closing),
    ...earlier
      .filter((r) => r.vehicleId === vehicleId && r.decision.outcome !== 'rejected')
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

/** Stations that sell that fuel. First, the cities where the card was already used or, if it's new, its fleet's. */
export function stationsFor(model: Model, cardId: string, fuel: string) {
  const selling = model.data.sites.filter((s) => s.type !== 'tank' && s.prices.some((p) => p.fuel === fuel))
  const fleetId = model.look.cards.get(cardId)?.fleetId
  const citiesOf = (test: (p: Model['purchases'][number]) => boolean) =>
    new Set(model.purchases.filter(test).map((p) => model.look.sites.get(p.op.siteId)?.city))
  const inCities = (cities: Set<string | undefined>) => selling.filter((s) => cities.has(s.city))

  let near = inCities(citiesOf((p) => p.op.cardId === cardId))
  if (!near.length) near = inCities(citiesOf((p) => p.op.fleetId === fleetId))
  return near.length ? { near, rest: selling.filter((s) => !near.includes(s)) } : { near: selling, rest: [] }
}
