import { type IDBPDatabase, openDB } from 'idb'
import type { NewRequest } from '../rules/new-request'
import type { Dataset } from './types'

/** What a person did over the data. It's deleted when the data is replaced. */
export interface Work {
  limits: Record<string, number>
  requests: NewRequest[]
}

export interface Saved {
  /** Null while the example is in use: it ships with the app */
  dataset: Dataset | null
  work: Work
}

export const emptyWork = (): Work => ({ limits: {}, requests: [] })

const STORE = 'state'
let db: Promise<IDBPDatabase> | null = null
const open = () =>
  (db ??= openDB('clara-fleet', 1, {
    upgrade: (d) => void d.createObjectStore(STORE),
  }))

/** Some browsers don't allow storage, for example inside another page. The app then works until it's reloaded. */
export async function load(): Promise<Saved & { persistent: boolean }> {
  try {
    const d = await open()
    const [dataset, work] = await Promise.all([d.get(STORE, 'dataset'), d.get(STORE, 'work')])
    return { dataset: dataset ?? null, work: work ?? emptyWork(), persistent: true }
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
