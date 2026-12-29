import { type Labels, labelOperations, type State, stateOf } from '../closing/labels'
import type { Period } from '../metrics/spending'
import { type Decision, lookup, type Lookup } from '../rules/decide'
import { Positions, reviewOperation, VehicleLog } from '../rules/history'
import { fuelItems, fuelOf, overcharge } from '../rules/prices'
import { buildOperations, dayOf, netCharge, type Operation, time } from './operations'
import type { Dataset } from './types'

export interface Purchase {
  op: Operation
  labels: Labels
  state: State
  review: Decision
  overcharge: ReturnType<typeof overcharge>
  /** What it cost, or what was authorized while the charge hasn't arrived */
  amount: number
}

/** Everything the screens need, worked out once per dataset. */
export interface Model {
  data: Dataset
  look: Lookup
  purchases: Purchase[]
  byId: Map<string, Purchase>
  log: VehicleLog
  positions: Positions
  period: Period
  /** The last moment in the data. New requests in the demo use it as their date. */
  closing: string
}

export function buildModel(data: Dataset): Model {
  const look = lookup(data)
  const operations = buildOperations(data)
  const log = new VehicleLog(operations)
  const positions = new Positions(data.events)
  const labels = labelOperations(operations, look)

  const purchases = operations.map((op): Purchase => {
    const l = labels.get(op.id)!
    const declared = op.request?.fuel ?? ''
    const line = fuelItems(op)[0]
    return {
      op,
      labels: l,
      state: stateOf(l),
      review: reviewOperation(look, op, log, positions),
      overcharge: overcharge(op, look.sites.get(op.siteId), line ? fuelOf(line.name, declared) : declared),
      amount: netCharge(op) ?? op.authorization?.amount ?? op.request?.amount ?? 0,
    }
  })

  let from = ''
  let to = ''
  let closing = ''
  for (const e of data.events) {
    const day = dayOf(e.occurredAt)
    if (!from || day < from) from = day
    if (day > to) to = day
    if (!closing || time(e.occurredAt) > time(closing)) closing = e.occurredAt
  }
  return {
    data,
    look,
    purchases,
    byId: new Map(purchases.map((p) => [p.op.id, p])),
    log,
    positions,
    period: { from, to },
    closing,
  }
}
