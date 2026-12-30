import type { Model, Purchase } from '../data/model'
import { daysWaiting } from './pending'

export interface Claim {
  purchase: Purchase
  /** What was charged above the documents */
  amount: number
  days: number
  /** The station already gave it back */
  returned: boolean
}

/** The differences the Admin decided to claim from the station, from the oldest one. The app doesn't contact anybody. */
export function claims(model: Model, refunds: string[]): Claim[] {
  return model.purchases
    .filter((p) => p.settled.difference > 0 && p.settled.answers.some((r) => r.question === 'amount' && r.choice === 'claim'))
    .sort((a, b) => Date.parse(a.op.at) - Date.parse(b.op.at))
    .map((purchase) => ({
      purchase,
      amount: purchase.settled.difference,
      days: daysWaiting(purchase.op.at, model.closing),
      returned: refunds.includes(purchase.op.id),
    }))
}
