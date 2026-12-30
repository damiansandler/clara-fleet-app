import { TOO_BIG, toNumber } from './cells'
import type { Dataset, FleetEvent } from './types'

export interface FillupRequest {
  at: string
  availableAt: string
  channel: string
  vehicleId: string
  driverId: string
  liters: number
  amount: number
  fuel: string
  odometer: number | null
  category: string
}

export interface ReceiptItem {
  name: string
  category: string
  liters: number | null
  amount: number
}

export interface Receipt {
  at: string
  availableAt: string
  fiscalKey: string
  plate: string
  /** Null if the photo didn't let it be read */
  liters: number | null
  amount: number
  items: ReceiptItem[]
  /** How well the photo was read, from 0 to 1. Null if the file doesn't say it. */
  confidence: number | null
}

/** One fuel purchase: everything that shares an operation number. */
export interface Operation {
  id: string
  /** When it was made: the network authorization or, without one, the request */
  at: string
  cardId: string
  /** The fleet of the card, because that's where the charge lands */
  fleetId: string
  siteId: string
  request: FillupRequest | null
  authorization: { at: string; amount: number; approved: boolean } | null
  clearing: { at: string; amount: number; deliveries: number } | null
  adjustments: { at: string; amount: number }[]
  reversal: { at: string } | null
  receipt: Receipt | null
  invoice: { at: string; fiscalKey: string; amount: number } | null
}

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' ? toNumber(v, false) : null)
const str = (v: unknown) => (v == null ? '' : String(v))
export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100
export const dayOf = (iso: string) => iso.slice(0, 10)
export const time = (iso: string) => Date.parse(iso)

/** The same moment, some minutes before or after, with the clock and the time zone of the files. */
export function shift(iso: string, minutes: number): string {
  const [, clock, rest] = /^(\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?)(.*)$/.exec(iso) ?? []
  if (!clock) return iso
  return new Date(Date.parse(`${clock.length === 16 ? `${clock}:00` : clock}Z`) + minutes * 6e4).toISOString().slice(0, 19) + rest
}

const TYPES = ['fillup_request', 'authorization', 'clearing', 'adjustment', 'reversal', 'receipt', 'fiscal_doc']

export function buildOperations(data: Dataset): Operation[] {
  const cardFleet = new Map(data.cards.map((c) => [c.id, c.fleetId]))
  const groups = new Map<string, FleetEvent[]>()
  for (const e of data.events) {
    if (!e.operationId || !TYPES.includes(e.type)) continue
    const group = groups.get(e.operationId)
    if (group) group.push(e)
    else groups.set(e.operationId, [e])
  }
  return [...groups].map(([id, events]) => build(id, events, cardFleet)).sort((a, b) => time(a.at) - time(b.at))
}

function build(id: string, events: FleetEvent[], cardFleet: Map<string, string>): Operation {
  const ofType = (type: string) => events.filter((e) => e.type === type)
  const [request] = ofType('fillup_request')
  const [authorization] = ofType('authorization')
  const [reversal] = ofType('reversal')
  const [receipt] = ofType('receipt')
  const [invoice] = ofType('fiscal_doc')
  // The network can send the same charge twice with the same reference. It counts once.
  const clearings = ofType('clearing')
  const charges = uniqueBy(clearings, (e) => str(e.data.network_ref) || e.id)
  const adjustments = uniqueBy(ofType('adjustment'), (e) => str(e.data.network_ref) || e.id)
  const first = authorization ?? request ?? events[0]
  const cardId = events.find((e) => e.cardId)?.cardId ?? ''

  return {
    id,
    at: first.occurredAt,
    cardId,
    fleetId: cardFleet.get(cardId) ?? events.find((e) => e.fleetId)?.fleetId ?? '',
    siteId: events.find((e) => e.siteId)?.siteId ?? '',
    request: request
      ? {
          at: request.occurredAt,
          availableAt: request.availableAt,
          channel: request.source,
          vehicleId: request.vehicleId,
          driverId: request.driverId,
          liters: num(request.data.liters)!,
          amount: num(request.data.amount_brl)!,
          fuel: str(request.data.fuel_type),
          odometer: num(request.data.odometer_km),
          category: str(request.data.category),
        }
      : null,
    authorization: authorization
      ? {
          at: authorization.occurredAt,
          amount: num(authorization.data.amount_brl)!,
          approved: str(authorization.data.result) === 'approved',
        }
      : null,
    clearing: charges.length
      ? {
          at: charges[0].occurredAt,
          amount: round2(charges.reduce((s, e) => s + num(e.data.amount_brl)!, 0)),
          deliveries: 1 + clearings.length - charges.length,
        }
      : null,
    adjustments: adjustments.map((e) => ({ at: e.occurredAt, amount: num(e.data.amount_brl)! })),
    reversal: reversal ? { at: reversal.occurredAt } : null,
    receipt: receipt
      ? {
          at: receipt.occurredAt,
          availableAt: receipt.availableAt,
          fiscalKey: str(receipt.data.fiscal_key),
          plate: str(receipt.data.plate),
          liters: num(receipt.data.liters),
          amount: num(receipt.data.amount_brl)!,
          items: items(receipt.data.items),
          confidence: num(receipt.data.confidence),
        }
      : null,
    invoice: invoice
      ? { at: invoice.occurredAt, fiscalKey: str(invoice.data.fiscal_key), amount: num(invoice.data.amount_brl)! }
      : null,
  }
}

function items(value: unknown): ReceiptItem[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((i) => {
    const amount = num(i?.amount_brl)
    if (amount == null || Math.abs(amount) > TOO_BIG) return []
    const liters = num(i.liters)
    return [{ name: str(i.name), category: str(i.category).toLowerCase(), liters: liters != null && liters > 0 && liters <= TOO_BIG ? liters : null, amount }]
  })
}

function uniqueBy<T>(list: T[], key: (item: T) => string): T[] {
  return [...new Map([...list].reverse().map((x) => [key(x), x])).values()].reverse()
}

/** Charge plus adjustments. Null when it was cancelled or hasn't been charged yet. */
export const netCharge = (op: Operation): number | null =>
  op.clearing && !op.reversal
    ? round2(op.clearing.amount + op.adjustments.reduce((s, a) => s + a.amount, 0))
    : null
