import { type Operation, time } from '../data/operations'
import type { FleetEvent } from '../data/types'
import { type Decision, decide, type Lookup, type Position, type Previous } from './decide'

/** Positions of each vehicle in order of arrival, to ask what was known at a given moment. */
export class Positions {
  private byVehicle = new Map<string, { known: number; happened: number; position: Position }[]>()

  constructor(events: FleetEvent[]) {
    for (const e of events) {
      if (e.type !== 'telematics' || !e.vehicleId) continue
      const entry = {
        known: time(e.availableAt),
        happened: time(e.occurredAt),
        position: { at: e.occurredAt, lat: e.data.lat as number, lon: e.data.lon as number },
      }
      const list = this.byVehicle.get(e.vehicleId)
      if (list) list.push(entry)
      else this.byVehicle.set(e.vehicleId, [entry])
    }
  }

  /** The most recent position before a moment, even if it arrived later. For looking back, not for deciding. */
  lastBefore(vehicleId: string, at: string): Position | null {
    const now = time(at)
    let best: { happened: number; position: Position } | null = null
    for (const e of this.byVehicle.get(vehicleId) ?? []) if (e.happened <= now && (!best || e.happened > best.happened)) best = e
    return best?.position ?? null
  }

  /** The most recent position that had already arrived. */
  lastKnown(vehicleId: string, at: string): Position | null {
    const now = time(at)
    let best: { happened: number; position: Position } | null = null
    for (const e of this.byVehicle.get(vehicleId) ?? []) {
      if (e.known <= now && e.happened <= now && (!best || e.happened > best.happened)) best = e
    }
    return best?.position ?? null
  }
}

/** Purchases of each vehicle, to ask which ones were known before a given moment. */
export class VehicleLog {
  private byVehicle = new Map<string, Operation[]>()

  constructor(operations: Operation[]) {
    for (const op of operations) {
      const id = op.request?.vehicleId
      if (!id) continue
      const list = this.byVehicle.get(id)
      if (list) list.push(op)
      else this.byVehicle.set(id, [op])
    }
  }

  before(vehicleId: string, at: string, exceptId = ''): Previous[] {
    const now = time(at)
    return (this.byVehicle.get(vehicleId) ?? [])
      .filter((op) => op.id !== exceptId && time(op.at) <= now && time(op.request!.availableAt) <= now)
      .filter((op) => !op.authorization || op.authorization.approved)
      .map((op) => ({
        at: op.at,
        odometer: op.request!.odometer,
        cancelled: !!op.reversal && time(op.reversal.at) <= now,
      }))
  }
}

/** Runs the rules over a purchase of the history, with only what was known when the network answered. */
export function reviewOperation(look: Lookup, op: Operation, log: VehicleLog, positions: Positions): Decision {
  const at = op.authorization?.at ?? op.at
  const known = op.request && time(op.request.availableAt) <= time(at) ? op.request : null
  return decide(
    look,
    {
      at,
      cardId: op.cardId,
      siteId: op.siteId,
      amount: op.authorization?.amount ?? op.request?.amount ?? op.clearing?.amount ?? 0,
      request: known,
      late: !known && !!op.request,
    },
    {
      limits: {},
      previous: known ? log.before(known.vehicleId, at, op.id) : [],
      position: known ? positions.lastKnown(known.vehicleId, at) : null,
    },
  )
}
