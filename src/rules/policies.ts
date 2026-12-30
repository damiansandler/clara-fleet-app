import type { Policy } from '../data/types'

/** Rules the app knows how to check, by their name in policies.csv. */
export const KNOWN_RULES = [
  'max_liters_pct_of_tank',
  'max_fillups_per_day',
  'min_hours_between_fillups',
  'km_per_l_min_pct',
  'km_per_l_max_pct',
  'max_station_distance_km',
  'max_signal_age_min',
  'blocked_site',
  'manager_approval_above_brl',
  // Read but not used yet: what a driver without signal can request, and the tank tolerance
  'offline_max_liters_pct_of_tank',
  'tank_tolerance_liters',
]

/** What the company asked for when the rule is broken. Anything unexpected is treated as an alert. */
export type Action = 'reject' | 'warn'
export const actionOf = (p: Policy): Action => (p.action === 'block' ? 'reject' : 'warn')

const inForce = (p: Policy, day: string) =>
  (!p.validFrom || p.validFrom.slice(0, 10) <= day) && (!p.validTo || day <= p.validTo.slice(0, 10))

/** The rule in force that day. If two overlap, the most recent one wins. */
export function policyOn(policies: Policy[], fleetId: string, rule: string, day: string): Policy | null {
  let found: Policy | null = null
  for (const p of policies) {
    if (p.fleetId !== fleetId || p.rule !== rule || !inForce(p, day)) continue
    if (!found || p.validFrom >= found.validFrom) found = p
  }
  return found
}

export const policiesOn = (policies: Policy[], fleetId: string, rule: string, day: string) =>
  policies.filter((p) => p.fleetId === fleetId && p.rule === rule && inForce(p, day))

/** Rules in force that day that came in the files and the app doesn't know how to check */
export const unknownPoliciesOn = (policies: Policy[], fleetId: string, day: string) =>
  policies.filter((p) => p.fleetId === fleetId && !KNOWN_RULES.includes(p.rule) && inForce(p, day))

/** The numeric value of a rule, or null if there is no rule or its value isn't a number. */
export function numericRule(policies: Policy[], fleetId: string, rule: string, day: string) {
  const policy = policyOn(policies, fleetId, rule, day)
  if (!policy) return null
  const value = Number(policy.value)
  return Number.isFinite(value) ? { value, action: actionOf(policy), policy } : null
}
