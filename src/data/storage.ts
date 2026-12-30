import { type IDBPDatabase, openDB } from 'idb'
import { type Export, withoutIds } from '../closing/exports'
import type { Resolution } from '../closing/resolve'
import type { RuleChanges } from '../rules/changes'
import { type FleetChanges, hasFleetChanges, noFleetChanges } from '../rules/fleet-changes'
import type { TankNote } from '../metrics/tanks'
import type { NewRequest } from '../rules/new-request'
import type { Waiting } from '../rules/outbox'
import type { Dataset } from './types'

/** What a person did over the data. It's deleted when the data is replaced. */
export interface Work {
  limits: Record<string, number>
  requests: NewRequest[]
  /** Rules the Admin changed. They apply to new requests only. */
  rules: RuleChanges
  /** What the Admin answered about purchases to review */
  resolutions: Resolution[]
  /** Purchases marked as reviewed. It doesn't change their labels. */
  reviewed: string[]
  /** Purchases whose receipt was asked to the driver. The message is simulated. */
  receiptAsks: string[]
  /** Purchases whose driver was asked which vehicle it was. The message is simulated. */
  driverAsks: string[]
  /** Claimed differences the station already gave back */
  refunds: string[]
  /** The files of journal entries that were downloaded, from the first one */
  exports: Export[]
  /** Vehicles, cards and prices the Admin changed. They apply to new requests only. */
  fleet: FleetChanges
  /** What the Admin wrote down about the company's own tanks */
  tankNotes: TankNote[]
  /** The driver has no signal. Only in the demo: it's switched by hand. */
  noSignal: boolean
  /** Requests made without signal, still on the phone */
  outbox: Waiting[]
}

export interface Saved {
  /** Null while the example is in use: it ships with the app */
  dataset: Dataset | null
  work: Work
}

export const emptyWork = (): Work => ({
  limits: {},
  requests: [],
  rules: { values: {}, sites: {} },
  resolutions: [],
  reviewed: [],
  receiptAsks: [],
  driverAsks: [],
  refunds: [],
  exports: [],
  fleet: noFleetChanges(),
  tankNotes: [],
  noSignal: false,
  outbox: [],
})

/** Without what was answered or marked about some purchases. A new request can take the number of one that was erased. */
export function withoutMarks(w: Work, ids: string[]): Work {
  const keep = (list: string[]) => list.filter((id) => !ids.includes(id))
  return {
    ...w,
    resolutions: w.resolutions.filter((r) => !ids.includes(r.purchaseId)),
    reviewed: keep(w.reviewed),
    receiptAsks: keep(w.receiptAsks),
    driverAsks: keep(w.driverAsks),
    refunds: keep(w.refunds),
    exports: withoutIds(w.exports, ids),
  }
}

/** Whether there is anything to erase */
export const hasWork = (w: Work) =>
  [w.requests, w.resolutions, w.reviewed, w.receiptAsks, w.driverAsks, w.refunds, w.exports, w.tankNotes, w.outbox].some((list) => list.length > 0) ||
  hasFleetChanges(w.fleet) ||
  [w.limits, w.rules.values, w.rules.sites].some((changes) => Object.keys(changes).length > 0)

const STORE = 'state'
// Its own name: the first version can be open in the same browser, with data of another shape.
let db: Promise<IDBPDatabase> | null = null
const open = () =>
  (db ??= openDB('clara-fleet-v2', 1, {
    upgrade: (d) => void d.createObjectStore(STORE),
  }))

/** Some browsers don't allow storage, for example inside another page. The app then works until it's reloaded. */
export async function load(): Promise<Saved & { persistent: boolean }> {
  try {
    const d = await open()
    const [dataset, work] = await Promise.all([d.get(STORE, 'dataset'), d.get(STORE, 'work')])
    return { dataset: dataset ?? null, work: { ...emptyWork(), ...work }, persistent: true }
  } catch {
    return { dataset: null, work: emptyWork(), persistent: false }
  }
}

export async function saveWork(work: Work) {
  await (await open()).put(STORE, work, 'work')
}

/** Data and work change together: there is never new data with the old requests. */
export async function replaceAll(dataset: Dataset | null) {
  const tx = (await open()).transaction(STORE, 'readwrite')
  await Promise.all([tx.store.put(dataset, 'dataset'), tx.store.put(emptyWork(), 'work'), tx.done])
}
