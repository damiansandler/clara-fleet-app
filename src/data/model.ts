import { type Labels, labelOperations, type State } from '../closing/labels'
import { type Export, type Exported, markExported } from '../closing/exports'
import { settle, type Resolution, type Settled } from '../closing/resolve'
import type { Period } from '../metrics/spending'
import { type TankNote, withTankNotes } from '../metrics/tanks'
import { type RuleChanges, withChanges } from '../rules/changes'
import { applyFleetChanges, type FleetChanges, newAssignment, noFleetChanges } from '../rules/fleet-changes'
import { type Stage, stageOf } from '../rules/exception'
import type { NewRequest } from '../rules/new-request'
import { type Decision, lookup, type Lookup } from '../rules/decide'
import { Positions, reviewOperation, VehicleLog } from '../rules/history'
import { fuelItems, fuelOf, overcharge } from '../rules/prices'
import { buildOperations, dayOf, netCharge, type Operation, time } from './operations'
import type { Dataset } from './types'

export interface Purchase {
  op: Operation
  /** What the data says. An answer of the Admin doesn't change it. */
  labels: Labels
  /** Where it stands with the answers of the Admin */
  settled: Settled
  /** Exported is ready too, and already in a file of journal entries */
  state: State | 'exported'
  review: Decision
  overcharge: ReturnType<typeof overcharge>
  /** What it cost, or what was authorized while the charge hasn't arrived */
  amount: number
  /** Only if it was requested in the demo and its payment simulated: what the app or the Admin had answered */
  stage?: Stage
  /** The last file of journal entries it was in */
  exported?: Exported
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
  const labels = labelOperations(operations, look, positions)

  const read = operations.map((op) => {
    const l = labels.get(op.id)!
    const declared = op.request?.fuel ?? ''
    const line = fuelItems(op)[0]
    return {
      op,
      labels: l,
      review: reviewOperation(look, op, log, positions),
      overcharge: overcharge(op, look.sites.get(op.siteId), line ? fuelOf(line.name, declared) : declared),
      amount: netCharge(op) ?? op.authorization?.amount ?? op.request?.amount ?? 0,
    }
  })

  const purchases = settled(read, [])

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

export type Unsettled = Omit<Purchase, 'settled' | 'state' | 'exported'>

function settled(purchases: Unsettled[], resolutions: Resolution[]): Purchase[] {
  const byId = new Map(purchases.map((p) => [p.op.id, p]))
  return purchases.map((p) => {
    const s = settle(p, byId, resolutions)
    return { ...p, settled: s, state: s.state }
  })
}

/**
 * The model with what was done on top: the requests of the demo already paid, the answers to the purchases to review,
 * what was already exported, changed rules, vehicles, cards and prices, and movements of the tanks.
 * The decisions of the history were already made with the rules of their day, so they stay the same.
 */
export function withWork(
  model: Model, resolutions: Resolution[], rules: RuleChanges, fleet: FleetChanges = noFleetChanges(),
  requests: NewRequest[] = [], exported: Export[] = [], tankNotes: TankNote[] = [],
): Model {
  const paid = requests.flatMap((r) => (r.paid ? [{ ...r.paid, stage: stageOf(r) }] : []))
  const all = paid.length ? [...model.purchases, ...paid].sort((a, b) => time(a.op.at) - time(b.op.at)) : model.purchases
  const purchases = markExported(resolutions.length || paid.length ? settled(all, resolutions) : model.purchases, exported)
  const byId = purchases === model.purchases ? model.byId : new Map(purchases.map((p) => [p.op.id, p]))
  const policies = withChanges(model.data.policies, rules, dayOf(model.closing))
  const assigned = resolutions.flatMap((r) => {
    const request = r.question === 'card' && r.choice === 'assign' && byId.get(r.purchaseId)?.op.request
    if (!request) return []
    const driver = model.data.assignments.find((a) => a.driverId === request.driverId)
    return [newAssignment({ ...request, driverName: driver?.driverName ?? request.driverId, cardId: byId.get(r.purchaseId)!.op.cardId, purchaseId: r.purchaseId }, model.closing)]
  })
  const changed = withTankNotes(applyFleetChanges(model.data, fleet, assigned), tankNotes)
  const data = policies === model.data.policies ? changed : { ...changed, policies }
  return {
    ...model,
    data,
    look: data === model.data ? model.look : lookup(data),
    purchases,
    byId,
  }
}

export const vehiclesOf = (purchases: Purchase[]) => new Map(purchases.map((p) => [p.op.id, p.settled.vehicleId]))
