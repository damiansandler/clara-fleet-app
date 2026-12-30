import { isCardBlockedAt, isRetiredOn } from './decide';
import { actionOf, numericRule, policiesOn } from './policies';
export const GROUPS = {
    limit: ['card-limit', 'tank-liters', 'fillups-per-day', 'hours-between', 'high-amount'],
    where: ['blocked-site', 'category', 'distance', 'price'],
    who: ['vehicle-retired', 'card-blocked', 'assignment', 'fuel'],
    odd: ['efficiency', 'odometer', 'tank-tolerance'],
};
/** The names, in the files, of the rules that can be edited. Stations have their own form. */
export const EDITABLE = {
    'fillups-per-day': ['max_fillups_per_day'],
    'tank-liters': ['max_liters_pct_of_tank'],
    distance: ['max_station_distance_km'],
    'hours-between': ['min_hours_between_fillups'],
    'high-amount': ['manager_approval_above_brl'],
    efficiency: ['km_per_l_min_pct', 'km_per_l_max_pct'],
};
const NUMERIC = [
    ['fillups-per-day', 'max_fillups_per_day'],
    ['tank-liters', 'max_liters_pct_of_tank'],
    ['distance', 'max_station_distance_km'],
    ['hours-between', 'min_hours_between_fillups'],
    ['high-amount', 'manager_approval_above_brl'],
    ['tank-tolerance', 'tank_tolerance_liters'],
];
/** The rules of a fleet on the closing day. Whether each one rejects or warns comes from the files. */
export function rulesOf(model, fleetId) {
    const { data, closing } = model;
    const today = closing.slice(0, 10);
    const cards = data.cards.filter((c) => c.fleetId === fleetId);
    const vehicles = data.vehicles.filter((v) => v.fleetId === fleetId);
    const row = (code, name) => {
        const rule = numericRule(data.policies, fleetId, name, today);
        return rule ? [{ code, action: rule.action, source: 'company', value: rule.value, ...change(data.policies, rule.policy) }] : [];
    };
    const sites = policiesOn(data.policies, fleetId, 'blocked_site', today);
    const min = numericRule(data.policies, fleetId, 'km_per_l_min_pct', today);
    const max = numericRule(data.policies, fleetId, 'km_per_l_max_pct', today);
    const numeric = Object.fromEntries(NUMERIC.map(([code, name]) => [code, row(code, name)]));
    const age = numericRule(data.policies, fleetId, 'max_signal_age_min', today);
    return [
        { code: 'card-limit', action: 'reject', source: 'company' },
        {
            code: 'blocked-site',
            action: sites.length && sites.every((p) => actionOf(p) === 'warn') ? 'warn' : 'reject',
            source: 'company',
            items: sites.map((p) => ({ name: model.look.sites.get(p.value)?.name ?? p.value, since: null })),
        },
        ...numeric['fillups-per-day'],
        ...numeric['tank-liters'],
        {
            code: 'category',
            action: 'reject',
            source: 'company',
            items: [...new Set(cards.flatMap((c) => c.allowedCategories))].map((name) => ({ name, since: null })),
        },
        {
            code: 'card-blocked',
            action: 'reject',
            source: 'company',
            items: cards.filter((c) => isCardBlockedAt(c, closing)).map((c) => ({ name: c.id, since: c.blockedAt })),
        },
        {
            code: 'vehicle-retired',
            action: 'reject',
            source: 'company',
            items: vehicles.filter((v) => isRetiredOn(v, today)).map((v) => ({ name: v.plate, since: v.retiredOn })),
        },
        ...numeric.distance.map((r) => ({ ...r, extra: age?.value })),
        ...numeric['hours-between'],
        ...numeric['high-amount'],
        ...(min || max
            ? [
                {
                    code: 'efficiency',
                    action: [min, max].some((r) => r?.action === 'reject') ? 'reject' : 'warn',
                    source: 'company',
                    value: min?.value,
                    extra: max?.value,
                },
            ]
            : []),
        ...['fuel', 'assignment', 'odometer', 'price'].map((code) => ({
            code,
            action: 'warn',
            source: 'app',
        })),
        ...numeric['tank-tolerance'],
    ];
}
/** If the value changed over time, since when it applies and what it was before. */
function change(policies, current) {
    const before = policies
        .filter((p) => p.fleetId === current.fleetId && p.rule === current.rule && p.validFrom < current.validFrom)
        .sort((a, b) => a.validFrom.localeCompare(b.validFrom))
        .at(-1);
    return before && Number(before.value) !== Number(current.value)
        ? { since: current.validFrom, before: Number(before.value) }
        : {};
}
export const fleetsWithRules = (model) => {
    const ids = new Set([...model.data.policies, ...model.data.cards].map((x) => x.fleetId));
    return model.data.fleets.filter((f) => ids.has(f.id));
};
