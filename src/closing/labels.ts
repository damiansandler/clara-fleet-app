import { type Operation, dayOf, netCharge, round2 } from '../data/operations'
import { isValidAt } from '../rules/assignments'
import { isRetiredOn, type Lookup } from '../rules/decide'
import { takes } from '../rules/fuels'
import type { Positions } from '../rules/history'
import { fuelItems, fuelOf } from '../rules/prices'
import { type Suggestion, suggestVehicle } from './suggest'

/**
 * The two labels of a fuel purchase.
 * Papers: do the charge, the receipt and the invoice say the same?
 * Vehicle: is there enough evidence that the expense belongs to that vehicle?
 * And, apart from them, whether the driver could use the card it was paid with.
 */

export type PapersReason = 'amount' | 'repeated-invoice' | 'shop' | 'no-charge' | 'no-documents'
export type VehicleReason = 'no-request' | 'unclear-receipt' | 'plate' | 'retired' | 'fuel' | 'receipt-fuel'

export interface Labels {
  papers: 'match' | 'mismatch' | 'waiting' | 'void'
  papersReasons: PapersReason[]
  /** What was charged above (or below) what the documents say */
  difference: number
  /** Purchases that aren't fuel */
  shopAmount: number
  /** Other purchases with the same invoice */
  sharedWith: string[]
  vehicle: 'confirmed' | 'doubt'
  vehicleReasons: VehicleReason[]
  /** The vehicle the expense is assigned to, if known */
  vehicleId: string | null
  /** Vehicles the card could be used with at that time, when there was no request */
  candidates: { vehicleId: string; driverName: string }[]
  /** Without a request or a plate that can be trusted: the most likely vehicle, and why */
  suggestion: Suggestion | null
  /** The request said one fuel, but the receipt confirms the one the vehicle uses. It's only a note. */
  fuelNote: { asked: string; receipt: string } | null
  /** The card wasn't assigned to that driver, vehicle and shift. Null if it was. */
  card: { owners: string[] } | null
}

/** One state per purchase, for the list. */
export type State = 'review' | 'waiting' | 'ready' | 'void'

/** Below this, a plate read from the receipt isn't enough on its own. In the case, the lowest are 0.31 and the next one is 0.86. */
const CLEAR_ENOUGH = 0.6

const cleanPlate = (plate: string) => plate.toUpperCase().replace(/[^A-Z0-9]/g, '')
const same = (a: number, b: number) => Math.abs(a - b) < 0.005

export function labelOperations(operations: Operation[], look: Lookup, positions: Positions): Map<string, Labels> {
  const byInvoice = new Map<string, string[]>()
  for (const op of operations) {
    const key = op.receipt?.fiscalKey || op.invoice?.fiscalKey
    if (!key || op.reversal) continue
    byInvoice.set(key, [...(byInvoice.get(key) ?? []), op.id])
  }
  const byPlate = new Map(look.data.vehicles.map((v) => [cleanPlate(v.plate), v.id]))

  return new Map(
    operations.map((op) => {
      const key = op.receipt?.fiscalKey || op.invoice?.fiscalKey
      const sharedWith = ((key && byInvoice.get(key)) || []).filter((id) => id !== op.id)
      const suggest = () => suggestVehicle(op, operations, look, positions)
      return [op.id, { ...papers(op, sharedWith), ...vehicle(op, look, byPlate, suggest) }]
    }),
  )
}

function papers(op: Operation, shared: string[]) {
  const base = { papersReasons: [] as PapersReason[], difference: 0, shopAmount: 0, sharedWith: [] as string[] }
  if (op.reversal || (op.authorization && !op.authorization.approved && !op.clearing)) {
    return { ...base, papers: 'void' as const }
  }
  const charged = netCharge(op)
  if (charged == null) return { ...base, papers: 'waiting' as const, papersReasons: ['no-charge' as const] }
  // A repeated invoice has to be settled by a person, even if its own never arrives.
  if (!shared.length && (!op.receipt || !op.invoice)) {
    return { ...base, papers: 'waiting' as const, papersReasons: ['no-documents' as const] }
  }

  const reasons: PapersReason[] = []
  const shopAmount = round2(
    (op.receipt?.items ?? [])
      .filter((i) => i.category && i.category !== 'fuel')
      .reduce((s, i) => s + i.amount, 0),
  )
  const receipt = op.receipt?.amount ?? charged
  const invoice = op.invoice?.amount ?? charged
  // With a repeated invoice, the amounts can't be compared: that invoice may belong to another purchase.
  if (shared.length) reasons.push('repeated-invoice')
  else if (!same(charged, receipt) || !same(charged, invoice)) reasons.push('amount')
  if (shopAmount > 0) reasons.push('shop')
  return {
    papers: reasons.length ? ('mismatch' as const) : ('match' as const),
    papersReasons: reasons,
    difference: round2(charged - (same(charged, receipt) ? invoice : receipt)),
    shopAmount,
    sharedWith: shared,
  }
}

function vehicle(op: Operation, look: Lookup, byPlate: Map<string, string>, suggest: () => Suggestion | null) {
  const plate = cleanPlate(op.receipt?.plate ?? '')
  const candidates = op.request
    ? []
    : look.data.assignments
        .filter((a) => a.cardId === op.cardId && isValidAt(a, op.at))
        .map((a) => ({ vehicleId: a.vehicleId, driverName: a.driverName }))
  const result = (vehicleId: string | null, reasons: VehicleReason[]) => ({
    vehicle: reasons.length ? ('doubt' as const) : ('confirmed' as const),
    vehicleReasons: reasons,
    vehicleId,
    candidates,
    suggestion: null as Suggestion | null,
    fuelNote: null as Labels['fuelNote'],
    card: null as Labels['card'],
  })

  if (!op.request) {
    const found = plate ? byPlate.get(plate) : undefined
    if (!found) return { ...result(null, ['no-request']), suggestion: suggest() }
    // One wrong letter can be the plate of another vehicle. With a request, both have to say the same; without it, a person confirms.
    if ((op.receipt!.confidence ?? 1) < CLEAR_ENOUGH) return { ...result(null, ['unclear-receipt']), suggestion: suggest() }
    const v = look.vehicles.get(found)!
    return result(found, isRetiredOn(v, dayOf(op.at)) ? ['retired'] : [])
  }

  const { vehicleId, driverId, fuel } = op.request
  const v = look.vehicles.get(vehicleId)
  const reasons: VehicleReason[] = []
  // Without a plate in vehicles.csv its code takes the place, and there is nothing to compare the receipt with.
  if (v?.plate && v.plate !== v.id && plate && plate !== cleanPlate(v.plate)) reasons.push('plate')
  if (v && isRetiredOn(v, dayOf(op.at))) reasons.push('retired')
  const assigned = look.data.assignments.some(
    (a) =>
      a.cardId === op.cardId && a.vehicleId === vehicleId && a.driverId === driverId && isValidAt(a, op.at),
  )
  const owners = look.data.assignments.filter((a) => a.cardId === op.cardId && a.driverId !== driverId && isValidAt(a, op.at))

  // The receipt weighs more than what was written in the request: it says what came out of the pump.
  const [line] = fuelItems(op)
  const poured = v?.fuel && line ? fuelOf(line.name, v.fuel) : ''
  const askedOther = !!v?.fuel && !!fuel && !takes(v.fuel, fuel)
  const confirmed = askedOther && !!poured && takes(v.fuel, poured) && !!plate && plate === cleanPlate(v.plate)
  if (poured && !takes(v!.fuel, poured)) reasons.push('receipt-fuel')
  else if (askedOther && !confirmed) reasons.push('fuel')
  return {
    ...result(vehicleId || null, reasons),
    fuelNote: confirmed ? { asked: fuel, receipt: poured } : null,
    card: assigned ? null : { owners: [...new Set(owners.map((a) => a.driverName))] },
  }
}
