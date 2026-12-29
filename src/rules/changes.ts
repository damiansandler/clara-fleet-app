import type { Policy } from '../data/types'
import { policiesOn, policyOn } from './policies'

/** What the Admin changed over the rules of the files. The files are never modified. */
export interface RuleChanges {
  /** Fleet and rule name → new value */
  values: Record<string, number>
  /** Fleet and station → whether it's blocked now */
  sites: Record<string, boolean>
}

const SEPARATOR = '\u0000'
export const changeKey = (fleetId: string, what: string) => fleetId + SEPARATOR + what

/** The policies that apply to a new request that day: those of the files, with the changes on top. */
export function withChanges(policies: Policy[], changes: RuleChanges, day: string): Policy[] {
  const values = Object.entries(changes.values)
  const sites = Object.entries(changes.sites)
  if (!values.length && !sites.length) return policies
  let result = policies
  for (const [key, value] of values) {
    const [fleetId, rule] = key.split(SEPARATOR)
    const current = policyOn(policies, fleetId, rule, day)
    result = result.map((p) => (p === current ? { ...p, value: String(value) } : p))
  }
  for (const [key, blocked] of sites) {
    const [fleetId, siteId] = key.split(SEPARATOR)
    const own = policiesOn(policies, fleetId, 'blocked_site', day)
    if (!blocked) result = result.filter((p) => !(own.includes(p) && p.value === siteId))
    else if (!own.some((p) => p.value === siteId)) {
      result = [
        ...result,
        {
          id: `app-${fleetId}-${siteId}`,
          fleetId,
          rule: 'blocked_site',
          value: siteId,
          // It does what the other blocked stations of that fleet do.
          action: own[0]?.action ?? 'block',
          validFrom: '',
          validTo: null,
        },
      ]
    }
  }
  return result
}

/** The value of the files. A rule can only be changed where it exists. */
export function originalValue(policies: Policy[], fleetId: string, rule: string, day: string): number | null {
  const value = Number(policyOn(policies, fleetId, rule, day)?.value ?? NaN)
  return Number.isFinite(value) ? value : null
}

export function changeValues(
  changes: RuleChanges,
  policies: Policy[],
  day: string,
  fleetIds: string[],
  next: Record<string, number>,
): RuleChanges {
  const values = { ...changes.values }
  for (const fleetId of fleetIds) {
    for (const [rule, value] of Object.entries(next)) {
      const original = originalValue(policies, fleetId, rule, day)
      if (original == null) continue
      // Back to the original value: it no longer counts as a change.
      if (original === value) delete values[changeKey(fleetId, rule)]
      else values[changeKey(fleetId, rule)] = value
    }
  }
  return { ...changes, values }
}

/** Adds or removes only these stations. The rest of each fleet's list stays as it is. */
export function changeSites(
  changes: RuleChanges,
  policies: Policy[],
  day: string,
  fleetIds: string[],
  next: Record<string, boolean>,
): RuleChanges {
  const sites = { ...changes.sites }
  for (const fleetId of fleetIds) {
    const own = policiesOn(policies, fleetId, 'blocked_site', day).map((p) => p.value)
    for (const [siteId, blocked] of Object.entries(next)) {
      if (own.includes(siteId) === blocked) delete sites[changeKey(fleetId, siteId)]
      else sites[changeKey(fleetId, siteId)] = blocked
    }
  }
  return { ...changes, sites }
}

export type ValueProblem = 'number' | 'whole' | 'order'

/** Values the app doesn't save because no request could be checked with them. */
export function problemWith(rule: string, value: number | null): ValueProblem | null {
  if (value == null || !(value > 0)) return 'number'
  return rule === 'max_fillups_per_day' && !Number.isInteger(value) ? 'whole' : null
}

/** The lowest kilometers per liter can't be above the highest. */
export const outOfOrder = (min: number | null, max: number | null) => min != null && max != null && min > max
