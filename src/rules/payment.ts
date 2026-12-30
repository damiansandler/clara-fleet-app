import { labelOperations } from '../closing/labels'
import type { Model, Unsettled } from '../data/model'
import { dayOf, type Operation, round2, shift } from '../data/operations'
import { isRetiredOn } from './decide'
import { canPay } from './exception'
import { NEW, type NewRequest } from './new-request'
import { fuelItems, fuelOf, overcharge } from './prices'

/** How stations write each fuel on the receipt */
const LINE: Record<string, string> = { gasoline: 'GASOLINA COMUM', ethanol: 'ETANOL HIDRATADO' }

/** What can happen after a request is approved, in the order it's offered */
export const OUTCOMES = ['complete', 'no-charge', 'no-documents', 'amount', 'shop', 'plate', 'twice', 'cancelled'] as const
export type Outcome = (typeof OUTCOMES)[number]

/** The purchases of the example that were charged above the receipt, or had shop items, differ by about this much */
const EXTRA = 0.05
const SHOP = 'CONVENIENCIA DIVERSOS'

/** The plate of another vehicle in use, of the same fleet if there is one */
function otherPlate(model: Model, r: NewRequest): string | null {
  const others = model.data.vehicles.filter((v) => v.id !== r.vehicleId && v.plate && !isRetiredOn(v, dayOf(r.at)))
  const fleetId = model.look.vehicles.get(r.vehicleId)?.fleetId
  return (others.find((v) => v.fleetId === fleetId) ?? others[0])?.plate ?? null
}

/** What can be simulated with this data: without a second vehicle no receipt can show the plate of another one. */
export const outcomesFor = (model: Model, r: NewRequest) => OUTCOMES.filter((o) => o !== 'plate' || otherPlate(model, r))

/**
 * What would arrive on its own after paying: the charge, the receipt and the invoice.
 * They carry the date of the demo, like the request, so nothing is dated after the data ends.
 * Each problem looks like it does in the files: the card is charged what was authorized, and it's the papers that differ.
 */
function operationOf(model: Model, r: NewRequest, outcome: Outcome): Operation {
  const { at, amount, liters } = r
  // Paid without signal: the network decided two minutes later, and everything else arrived when the signal came back.
  const late = r.offline?.paid
  const decided = late ? shift(at, 2) : at
  const known = late ? model.closing : at
  const fiscalKey = `DEMO-${r.id.slice(NEW.length)}`
  const name = LINE[r.fuel] ?? r.fuel.replaceAll('_', ' ').toUpperCase()
  const extra = round2(amount * EXTRA)
  const documented = outcome === 'amount' ? round2(amount - extra) : amount
  // With something from the shop, less fuel went in: the price per liter is the same.
  const poured = outcome === 'shop' ? round2(liters * (1 - EXTRA)) : liters
  const fuel = { name, category: 'fuel', liters: poured, amount: outcome === 'shop' ? round2(amount - extra) : documented }
  const items = outcome === 'shop' ? [fuel, { name: SHOP, category: 'shop', liters: null, amount: extra }] : [fuel]
  const plate = (outcome === 'plate' && otherPlate(model, r)) || (model.look.vehicles.get(r.vehicleId)?.plate ?? '')
  const papers = outcome !== 'no-documents'
  const charged = outcome !== 'no-charge' && outcome !== 'cancelled'
  return {
    id: r.id,
    at: decided,
    cardId: r.cardId,
    fleetId: model.look.cards.get(r.cardId)?.fleetId ?? '',
    siteId: r.siteId,
    request: { at, availableAt: known, channel: r.channel ?? 'app', vehicleId: r.vehicleId, driverId: r.driverId, liters, amount, fuel: r.fuel, odometer: r.odometer, category: 'fuel' },
    authorization: { at: decided, amount, approved: true },
    clearing: charged ? { at: known, amount, deliveries: outcome === 'twice' ? 2 : 1 } : null,
    adjustments: [],
    reversal: outcome === 'cancelled' ? { at: known } : null,
    receipt: papers ? { at: decided, availableAt: known, fiscalKey, plate, liters: poured, amount: documented, items, confidence: null } : null,
    invoice: papers ? { at: known, fiscalKey, amount: documented } : null,
  }
}

/** The request with what was simulated after it. It's worked out once: a price or a rule changed later doesn't touch it. */
export function withPayment(model: Model, r: NewRequest, outcome: Outcome = 'complete'): NewRequest {
  if (!canPay(r)) return r
  const op = operationOf(model, r, outcome)
  const [line] = fuelItems(op)
  const paid: Unsettled = {
    op,
    labels: labelOperations([op], model.look, model.positions).get(op.id)!,
    review: r.decision,
    overcharge: overcharge(op, model.look.sites.get(op.siteId), line ? fuelOf(line.name, r.fuel) : r.fuel),
    amount: r.amount,
  }
  return { ...r, paid, outcome }
}

/** Once paid it's one more purchase, and it's no longer listed as a request. */
export const unpaid = (requests: NewRequest[]) => requests.filter((r) => !r.paid)
