import type { Purchase } from '../data/model'
import { round2 } from '../data/operations'
import type { Reason } from '../rules/exception'
import type { Labels, State } from './labels'

/**
 * What the Admin answers about a purchase the app can't settle by itself.
 * One question per problem, always with a reason. The label of the data is kept.
 */
export type Question = 'vehicle' | 'repeated-invoice' | 'amount' | 'shop'

export type Answer =
  | { question: 'vehicle'; vehicleId: string }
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
  const vehicle = find('vehicle')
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
  const asked: Question[] = [...(labels.papers !== 'void' && labels.vehicle === 'doubt' ? (['vehicle'] as const) : []), ...papers]
  const open = asked.filter((q) => !find(q))

  const state = (): State => {
    if (labels.papers === 'void') return 'void'
    // Its own invoice is still missing, so the rest of the papers can't be settled.
    if (invoice?.choice === 'other') return open.includes('vehicle') ? 'review' : 'waiting'
    if (open.length) return 'review'
    return labels.papers === 'waiting' ? 'waiting' : 'ready'
  }
  return {
    state: state(),
    vehicleId: vehicle?.vehicleId ?? labels.vehicleId,
    open: invoice?.choice === 'other' ? open.filter((q) => q === 'vehicle') : open,
    answers: answers.filter((r) => asked.includes(r.question)),
    difference,
  }
}

/** An invoice can only be confirmed in one purchase. Returns the one that already has it. */
export const invoiceTakenBy = (labels: Labels, resolutions: Resolution[]) =>
  resolutions.find(
    (r) => r.question === 'repeated-invoice' && r.choice === 'mine' && labels.sharedWith.includes(r.purchaseId),
  )?.purchaseId ?? null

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
