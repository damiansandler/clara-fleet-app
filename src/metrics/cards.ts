import type { Purchase } from '../data/model'
import { netCharge, round2 } from '../data/operations'

/** What was charged to each card. A card can have more than one driver, so it isn't what a driver spent. */
export function cardSpending(purchases: Purchase[]): Map<string, number> {
  const cards = new Map<string, number>()
  for (const { op } of purchases) cards.set(op.cardId, round2((cards.get(op.cardId) ?? 0) + (netCharge(op) ?? 0)))
  return cards
}

/** The liters of the purchases that weren't cancelled: the receipt's or, without one, the request's. */
export const litersOf = (purchases: Purchase[]) =>
  round2(purchases.reduce((s, p) => s + (p.state === 'void' ? 0 : (p.op.receipt?.liters ?? p.op.request?.liters ?? 0)), 0))
