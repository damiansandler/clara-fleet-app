import type { Purchase } from '../data/model'
import { round2 } from '../data/operations'
import type { Reason } from '../rules/exception'
import type { State } from './labels'

/**
 * What the Admin answers about a purchase the app can't settle by itself.
 * One question per problem, always with a reason. The label of the data is kept.
 */
export type Question = 'vehicle' | 'card' | 'repeated-invoice' | 'amount' | 'shop'

export type Answer =
  | { question: 'vehicle'; vehicleId: string; /** It was marked as retired, and it's still in use */ stillInUse?: boolean }
  /** Whether the driver could pay with that card: this time, from now on, or not */
  | { question: 'card'; choice: 'once' | 'assign' | 'wrong' }
  /** The invoice is from this purchase, or from another one */
  | { question: 'repeated-invoice'; choice: 'mine' | 'other' }
  | { question: 'amount'; choice: 'claim' | 'accept' }
  | { question: 'shop'; choice: 'company' | 'driver' }

export type Resolution = Answer & {
  purchaseId: string
  reason: Reason
  at: string
  /** What the labels said when it was answered */
  before: string[]
}

export interface Settled {
  state: State
  /** The vehicle the expense goes to: the one of the data or the one the Admin chose */
  vehicleId: string | null
  /** Questions without an answer, in the order they are asked */
  open: Question[]
  answers: Resolution[]
  /** What was charged above (or below) the documents, once it's known which invoice it is */
  difference: number
}

type Base = Pick<Purchase, 'op' | 'labels'>

/** The amount of the invoice several purchases show. Only one of them received it. */
const sharedInvoiceAmount = (p: Base, byId: Map<string, Base>) =>
  [p, ...p.labels.sharedWith.map((id) => byId.get(id))].find((x) => x?.op.invoice)?.op.invoice?.amount ?? null

/** If that amount is the one that was charged here. Null when there is nothing to compare. */
export function invoiceFits(p: Pick<Purchase, 'op' | 'labels' | 'amount'>, byId: Map<string, Purchase>): boolean | null {
  const invoice = sharedInvoiceAmount(p, byId)
  return invoice == null ? null : Math.abs(invoice - p.amount) < 0.005
}

export function settle(p: Base & { amount: number }, byId: Map<string, Base>, all: Resolution[]): Settled {
  const { labels } = p
  const answers = all.filter((r) => r.purchaseId === p.op.id)
  const find = <Q extends Question>(q: Q) => answers.find((r): r is Extract<Resolution, { question: Q }> => r.question === q)
  // An answer only counts while the data still raises that question.
  const vehicle = labels.vehicle === 'doubt' ? find('vehicle') : undefined
  const invoice = find('repeated-invoice')

  let difference = labels.difference
  const papers: Question[] = []
  if (labels.papers === 'mismatch') {
    if (labels.papersReasons.includes('repeated-invoice')) {
      papers.push('repeated-invoice')
      const amount = sharedInvoiceAmount(p, byId)
      // Now that it's known to be this one, its amount can be compared.
      if (invoice?.choice === 'mine' && amount != null) difference = round2(p.amount - amount)
      if (invoice?.choice === 'mine' && difference !== 0) papers.push('amount')
    }
    if (labels.papersReasons.includes('amount')) papers.push('amount')
    if (labels.papersReasons.includes('shop')) papers.push('shop')
  }
  const asked: Question[] =
    labels.papers === 'void'
      ? []
      : [...(labels.vehicle === 'doubt' ? (['vehicle'] as const) : []), ...(labels.card ? (['card'] as const) : []), ...papers]
  const NOT_PAPERS: Question[] = ['vehicle', 'card']
  const open = asked.filter((q) => !find(q))

  const state = (): State => {
    if (labels.papers === 'void') return 'void'
    // Its own invoice is still missing, so the rest of the papers can't be settled.
    if (invoice?.choice === 'other') return open.some((q) => NOT_PAPERS.includes(q)) ? 'review' : 'waiting'
    if (open.length) return 'review'
    return labels.papers === 'waiting' ? 'waiting' : 'ready'
  }
  return {
    state: state(),
    vehicleId: vehicle?.vehicleId ?? labels.vehicleId,
    open: invoice?.choice === 'other' ? open.filter((q) => NOT_PAPERS.includes(q)) : open,
    answers: answers.filter((r) => asked.includes(r.question)),
    difference,
  }
}

/**
 * One answer for all the purchases that show the same invoice: it's from one of them, or from none.
 * The others keep waiting for their own.
 */
export function withInvoiceOwner(
  all: Resolution[], group: string[], ownerId: string | null, record: Pick<Resolution, 'reason' | 'at' | 'before'>,
): Resolution[] {
  return group.reduce(
    (list, purchaseId) =>
      withResolution(withoutResolution(list, purchaseId, 'repeated-invoice'), {
        question: 'repeated-invoice', choice: purchaseId === ownerId ? 'mine' : 'other', purchaseId, ...record,
      }),
    all,
  )
}

/** Takes an answer back. If it was about the invoice, what depended on it goes too. */
export const withoutResolution = (all: Resolution[], purchaseId: string, question: Question) =>
  all.filter(
    (r) =>
      r.purchaseId !== purchaseId ||
      (r.question !== question && !(question === 'repeated-invoice' && r.question === 'amount')),
  )

/** A new answer replaces the one that question had. */
export const withResolution = (all: Resolution[], next: Resolution): Resolution[] => [
  ...withoutResolution(all, next.purchaseId, next.question),
  next,
]
