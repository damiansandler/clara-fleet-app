import type { Model } from '../data/model'
import { dayOf } from '../data/operations'
import type { Finding, FindingCode } from './decide'
import type { RequestForm } from './new-request'
import { numericRule } from './policies'

export type CheckId = 'station' | 'fuel' | 'card' | 'limit' | 'tank' | 'vehicle' | 'day' | 'other'
export interface Check {
  id: CheckId
  /** Why it can't fill up there. Without one, that part is fine. */
  problem?: Finding
  /** What it's compared with: the amount per fill-up or the liters */
  max?: number
}

const OF: Partial<Record<FindingCode, CheckId>> = {
  'blocked-site': 'station', fuel: 'fuel', category: 'fuel', 'card-blocked': 'card', 'card-limit': 'limit', 'high-amount': 'limit',
  'tank-liters': 'tank', 'vehicle-retired': 'vehicle', 'fillups-per-day': 'day',
}
const idOf = (f: Finding) => OF[f.code] ?? 'other'

/** What stops a fill-up without signal. The rest are notices for the Admin, who sees them when the request arrives. */
export const stops = (found: Finding[]) => found.filter((f) => f.action === 'reject' || f.code === 'fuel')

/**
 * What the phone can check on its own, with the data it had. It isn't an approval: something may have changed since,
 * and the network decides at the time of payment.
 */
export function phoneChecks(model: Model, form: RequestForm, found: Finding[], limits: Record<string, number>): Check[] {
  const problems = stops(found)
  const card = model.look.cards.get(form.cardId)
  const tank = model.look.vehicles.get(form.vehicleId)?.tankLiters
  const share = numericRule(model.data.policies, card?.fleetId ?? '', 'max_liters_pct_of_tank', dayOf(model.closing))?.value
  const limit = limits[form.cardId] ?? card?.limit
  const always: Check[] = [{ id: 'station' }, { id: 'fuel' }, { id: 'card' }]
  if (limit != null) always.push({ id: 'limit', max: limit })
  if (tank != null && share) always.push({ id: 'tank', max: (tank * share) / 100 })
  for (const f of problems) if (!always.some((c) => c.id === idOf(f))) always.push({ id: idOf(f) })
  return always.map((c) => ({ ...c, problem: problems.find((f) => idOf(f) === c.id) }))
}
