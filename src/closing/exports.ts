import type { Purchase } from '../data/model'
import { round2 } from '../data/operations'
import type { Period } from '../metrics/spending'

/** One file of journal entries that was downloaded. Whether it was loaded somewhere, the app can't know. */
export interface Export {
  n: number
  at: string
  period: Period
  /** What it had when it was made. It doesn't change after. */
  count: number
  amount: number
  file: string
  text: string
  /** Its purchases, without the ones of the demo that were erased later */
  ids: string[]
  /** The ones the Admin put back on the list */
  returned: string[]
}

/** The last file a purchase was in, and whether it was put back on the list since */
export interface Exported {
  n: number
  at: string
  file: string
  returned: boolean
}

export const nextNumber = (list: Export[]) => Math.max(0, ...list.map((e) => e.n)) + 1

export function withExport(list: Export[], made: { at: string; period: Period; file: string; text: string }, purchases: Purchase[]): Export[] {
  if (!purchases.length) return list
  const amount = round2(purchases.reduce((s, p) => s + p.amount, 0))
  return [...list, { ...made, n: nextNumber(list), count: purchases.length, amount, ids: purchases.map((p) => p.op.id), returned: [] }]
}

/** The ones of a file that are still counted as exported */
export const standing = (e: Export) => e.ids.filter((id) => !e.returned.includes(id))

/** Puts back on the list the purchases of a file: one of them, or all. */
export const giveBack = (list: Export[], n: number, id?: string): Export[] =>
  list.map((e) => (e.n === n ? { ...e, returned: id ? [...new Set([...e.returned, id])] : e.ids } : e))

/** A new request can take the number of one that was erased, so the file no longer answers for it. */
export const withoutIds = (list: Export[], ids: string[]): Export[] => {
  const keep = (all: string[]) => all.filter((id) => !ids.includes(id))
  return list.map((e) => ({ ...e, ids: keep(e.ids), returned: keep(e.returned) }))
}

/** What is ready and already in a file stops being on the list, so it's never exported twice without knowing. */
export function markExported(purchases: Purchase[], list: Export[]): Purchase[] {
  const last = new Map<string, Exported>()
  for (const e of list) for (const id of e.ids) last.set(id, { n: e.n, at: e.at, file: e.file, returned: e.returned.includes(id) })
  if (!last.size) return purchases
  return purchases.map((p) => {
    const exported = last.get(p.op.id)
    if (!exported) return p
    return { ...p, exported, state: p.state === 'ready' && !exported.returned ? 'exported' : p.state }
  })
}
