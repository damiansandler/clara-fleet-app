import type { Model, Purchase } from '../data/model'
import { dayOf } from '../data/operations'
import { inPeriod, type Period } from '../metrics/spending'
import { stageOf } from '../rules/exception'
import type { NewRequest } from '../rules/new-request'
import type { Question } from './resolve'

/** Whole days between two dates, by the calendar of the files. */
export const daysWaiting = (at: string, closing: string) =>
  Math.round((Date.parse(dayOf(closing)) - Date.parse(dayOf(at))) / 864e5)

/** What the closing needs. What is pending is always complete; what is ready follows the period. */
export function closingLists(model: Model, period: Period) {
  const of = (state: Purchase['state']) => model.purchases.filter((p) => p.state === state)
  const ready = of('ready')
  const inside = ready.filter((p) => inPeriod(p.op.at, period))
  return { review: of('review'), waiting: of('waiting'), ready: inside, readyOutside: ready.length - inside.length }
}

/** What a purchase that isn't complete is waiting for. The charge comes by itself; a receipt can be asked for. */
export const waitsFor = (p: Purchase): 'charge' | 'documents' | null =>
  p.state !== 'waiting' ? null : p.labels.papersReasons.includes('no-charge') ? 'charge' : 'documents'

/** Why it has to be reviewed. An answered question no longer counts as a reason. */
export function reasonsOf(p: Purchase): string[] {
  const { open } = p.settled
  const papers = p.labels.papers === 'mismatch' ? p.labels.papersReasons.filter((r) => open.includes(r as Question)) : []
  // The invoice was confirmed and its amount doesn't match: a new question, not one of the data.
  const later = open.includes('amount') && !papers.includes('amount') ? ['amount'] : []
  return [...papers, ...later, ...(open.includes('vehicle') ? p.labels.vehicleReasons : []), ...(open.includes('card') ? ['assignment'] : [])]
}

/** What is said under the state: why it needs a review, or what it waits for. */
export const notesOf = (p: Purchase): string[] =>
  p.state === 'review'
    ? reasonsOf(p)
    : p.state === 'waiting'
      ? p.labels.papers === 'waiting' ? p.labels.papersReasons : ['no-documents']
      : []

export type Urgent = { kind: 'authorize'; request: NewRequest } | { kind: 'papers' | 'vehicle' | 'card'; purchase: Purchase }

const kindOf = (open: Question[]): 'papers' | 'vehicle' | 'card' =>
  open.some((q) => q !== 'vehicle' && q !== 'card') ? 'papers' : open.includes('vehicle') ? 'vehicle' : 'card'

/** What to solve first: whoever is waiting at a station and then the oldest purchases to review. */
export function mostUrgent(model: Model, requests: NewRequest[], howMany: number): Urgent[] {
  const asked = requests.filter((r) => stageOf(r) === 'asked').map((request) => ({ kind: 'authorize' as const, request }))
  const review = model.purchases
    .filter((p) => p.state === 'review')
    .sort((a, b) => Date.parse(a.op.at) - Date.parse(b.op.at))
    .map((purchase) => ({
      kind: kindOf(purchase.settled.open),
      purchase,
    }))
  return [...asked, ...review].slice(0, howMany)
}

/**
 * Once a purchase is solved, the next one of the list it was in: from the one to review to the next one to review, and
 * from one whose receipt was asked for to the next one nobody asked for.
 */
export function nextOne(model: Model, purchase: Purchase, asked: string[]): { list: 'review' | 'documents'; purchase: Purchase; left: number } | null {
  const after = (list: 'review' | 'documents', left: Purchase[]) =>
    left.length ? { list, purchase: left.find((p) => p.op.at > purchase.op.at) ?? left[0], left: left.length } : null
  if (purchase.state !== 'review' && purchase.settled.answers.length) return after('review', model.purchases.filter((p) => p.state === 'review'))
  if (waitsFor(purchase) === 'documents' && asked.includes(purchase.op.id))
    return after('documents', model.purchases.filter((p) => waitsFor(p) === 'documents' && !asked.includes(p.op.id)))
  return null
}
