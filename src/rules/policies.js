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
];
export const actionOf = (p) => (p.action === 'block' ? 'reject' : 'warn');
const inForce = (p, day) => (!p.validFrom || p.validFrom.slice(0, 10) <= day) && (!p.validTo || day <= p.validTo.slice(0, 10));
/** The rule in force that day. If two overlap, the most recent one wins. */
export function policyOn(policies, fleetId, rule, day) {
    let found = null;
    for (const p of policies) {
        if (p.fleetId !== fleetId || p.rule !== rule || !inForce(p, day))
            continue;
        if (!found || p.validFrom >= found.validFrom)
            found = p;
    }
    return found;
}
export const policiesOn = (policies, fleetId, rule, day) => policies.filter((p) => p.fleetId === fleetId && p.rule === rule && inForce(p, day));
/** The numeric value of a rule, or null if there is no rule or its value isn't a number. */
export function numericRule(policies, fleetId, rule, day) {
    const policy = policyOn(policies, fleetId, rule, day);
    if (!policy)
        return null;
    const value = Number(policy.value);
    return Number.isFinite(value) ? { value, action: actionOf(policy), policy } : null;
}
