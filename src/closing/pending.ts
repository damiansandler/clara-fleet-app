import type { Model, Purchase } from '../data/model'
import { dayOf } from '../data/operations'
import { inPeriod, type Period } from '../metrics/spending'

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
