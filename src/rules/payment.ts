import { labelOperations } from '../closing/labels'
import type { Model, Unsettled } from '../data/model'
import type { Operation } from '../data/operations'
import { canPay } from './exception'
import { NEW, type NewRequest } from './new-request'
import { fuelItems, fuelOf, overcharge } from './prices'

/** How stations write each fuel on the receipt */
const LINE: Record<string, string> = { gasoline: 'GASOLINA COMUM', ethanol: 'ETANOL HIDRATADO' }

/**
 * What would arrive on its own after paying: the charge, the receipt and the invoice, all for what was requested.
 * They carry the date of the demo, like the request, so nothing is dated after the data ends.
 */
function operationOf(model: Model, r: NewRequest): Operation {
  const { at, amount, liters } = r
  const fiscalKey = `DEMO-${r.id.slice(NEW.length)}`
  const name = LINE[r.fuel] ?? r.fuel.replaceAll('_', ' ').toUpperCase()
  return {
    id: r.id,
    at,
    cardId: r.cardId,
    fleetId: model.look.cards.get(r.cardId)?.fleetId ?? '',
    siteId: r.siteId,
    request: { at, availableAt: at, channel: 'app', vehicleId: r.vehicleId, driverId: r.driverId, liters, amount, fuel: r.fuel, odometer: r.odometer, category: 'fuel' },
    authorization: { at, amount, approved: true },
    clearing: { at, amount, deliveries: 1 },
    adjustments: [],
    reversal: null,
    receipt: { at, availableAt: at, fiscalKey, plate: model.look.vehicles.get(r.vehicleId)?.plate ?? '', liters, amount, items: [{ name, category: 'fuel', liters, amount }] },
    invoice: { at, fiscalKey, amount },
  }
}

/** The request with its simulated payment. It's worked out once: a price or a rule changed later doesn't touch it. */
export function withPayment(model: Model, r: NewRequest): NewRequest {
  if (r.paid || !canPay(r)) return r
  const op = operationOf(model, r)
  const [line] = fuelItems(op)
  const paid: Unsettled = {
    op,
    labels: labelOperations([op], model.look, model.positions).get(op.id)!,
    review: r.decision,
    overcharge: overcharge(op, model.look.sites.get(op.siteId), line ? fuelOf(line.name, r.fuel) : r.fuel),
    amount: r.amount,
  }
  return { ...r, paid }
}

/** Once paid it's one more purchase, and it's no longer listed as a request. */
export const unpaid = (requests: NewRequest[]) => requests.filter((r) => !r.paid)
