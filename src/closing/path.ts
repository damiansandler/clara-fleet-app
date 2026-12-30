import type { Operation } from '../data/operations'

export type PathStep =
  | { kind: 'request' | 'authorization' | 'reversal' | 'receipt' | 'invoice' | 'charge'; at?: string }
  | { kind: 'adjustment'; at: string; amount: number }

/**
 * What happened with a purchase, by date. What never happened, such as a request nobody sent, goes where it should have been:
 * the request first, and the papers still to come at the end. With the same time, the usual order stays.
 */
export function pathOf(op: Operation): PathStep[] {
  // Without a payment there is nothing to wait for.
  const expected = !op.authorization || op.authorization.approved
  const steps: PathStep[] = []
  if (op.authorization) steps.push({ kind: 'authorization', at: op.authorization.at })
  if (op.reversal) steps.push({ kind: 'reversal', at: op.reversal.at })
  if (op.receipt || expected) steps.push({ kind: 'receipt', at: op.receipt?.at })
  if (op.invoice || expected) steps.push({ kind: 'invoice', at: op.invoice?.at })
  if (op.clearing || (expected && !op.reversal)) steps.push({ kind: 'charge', at: op.clearing?.at })
  steps.push(...op.adjustments.map((a) => ({ kind: 'adjustment' as const, at: a.at, amount: a.amount })))
  const when = (s: PathStep) => (s.at ? Date.parse(s.at) : Infinity)
  const byDate = (list: PathStep[]) => list.sort((a, b) => (when(a) === when(b) ? 0 : when(a) - when(b)))
  return op.request ? byDate([{ kind: 'request', at: op.request.at }, ...steps]) : [{ kind: 'request' }, ...byDate(steps)]
}
