import { dayOf, time } from '../data/operations';
import { isValidAt } from './assignments';
import { actionOf, numericRule, policiesOn } from './policies';
export const lookup = (data) => ({
    data,
    cards: new Map(data.cards.map((c) => [c.id, c])),
    vehicles: new Map(data.vehicles.map((v) => [v.id, v])),
    sites: new Map(data.sites.map((s) => [s.id, s])),
});
export const isRetiredOn = (v, day) => v.retiredOn ? v.retiredOn.slice(0, 10) <= day : v.status === 'retired';
export const isCardBlockedAt = (c, at) => c.status !== '' && c.status !== 'active' && (!c.blockedAt || time(c.blockedAt) <= time(at));
export function decide(look, ask, facts) {
    const { data } = look;
    const day = dayOf(ask.at);
    const card = look.cards.get(ask.cardId);
    const site = look.sites.get(ask.siteId);
    const fleetId = card?.fleetId ?? '';
    const rule = (name) => numericRule(data.policies, fleetId, name, day);
    const found = [];
    // The card, the amount and the station: always checked, with or without a request.
    if (card) {
        const limit = facts.limits[card.id] ?? card.limit;
        if (limit != null && ask.amount > limit) {
            found.push({ code: 'card-limit', action: 'reject', value: ask.amount, limit });
        }
        if (isCardBlockedAt(card, ask.at)) {
            found.push({ code: 'card-blocked', action: 'reject', text: card.blockedAt ?? undefined });
        }
    }
    const blocked = policiesOn(data.policies, fleetId, 'blocked_site', day).find((p) => p.value === ask.siteId);
    if (blocked)
        found.push({ code: 'blocked-site', action: actionOf(blocked), text: site?.name ?? ask.siteId });
    const high = rule('manager_approval_above_brl');
    if (high && ask.amount > high.value) {
        found.push({ code: 'high-amount', action: high.action, value: ask.amount, limit: high.value });
    }
    if (ask.request)
        checkVehicle(look, ask, ask.request, facts, fleetId, found);
    else
        found.push({ code: ask.late ? 'late-request' : 'no-request', action: 'warn' });
    found.sort((a, b) => Number(b.action === 'reject') - Number(a.action === 'reject'));
    const outcome = !found.length ? 'approved' : found[0].action === 'reject' ? 'rejected' : 'approved-with-alert';
    return { findings: found, outcome };
}
function checkVehicle(look, ask, request, facts, fleetId, found) {
    const { data } = look;
    const day = dayOf(ask.at);
    const card = look.cards.get(ask.cardId);
    const vehicle = look.vehicles.get(request.vehicleId);
    const site = look.sites.get(ask.siteId);
    const rule = (name) => numericRule(data.policies, fleetId, name, day);
    if (card?.allowedCategories.length && request.category && !card.allowedCategories.includes(request.category)) {
        found.push({ code: 'category', action: 'reject', text: request.category });
    }
    if (vehicle && isRetiredOn(vehicle, day)) {
        found.push({ code: 'vehicle-retired', action: 'reject', text: vehicle.retiredOn ?? undefined });
    }
    const tank = rule('max_liters_pct_of_tank');
    if (tank && vehicle?.tankLiters != null && request.liters > (vehicle.tankLiters * tank.value) / 100) {
        found.push({
            code: 'tank-liters',
            action: tank.action,
            value: request.liters,
            limit: vehicle.tankLiters,
            extra: tank.value,
        });
    }
    const live = facts.previous.filter((p) => !p.cancelled);
    const perDay = rule('max_fillups_per_day');
    const today = live.filter((p) => dayOf(p.at) === day).length;
    if (perDay && today + 1 > perDay.value) {
        found.push({ code: 'fillups-per-day', action: perDay.action, value: today, limit: perDay.value });
    }
    const last = live.at(-1);
    const gap = rule('min_hours_between_fillups');
    if (gap && last) {
        const hours = (time(ask.at) - time(last.at)) / 36e5;
        if (hours < gap.value) {
            found.push({ code: 'hours-between', action: gap.action, value: hours, limit: gap.value });
        }
    }
    const reach = rule('max_station_distance_km');
    const age = rule('max_signal_age_min');
    if (reach && facts.position && site?.lat != null && site.lon != null) {
        const minutes = (time(ask.at) - time(facts.position.at)) / 6e4;
        const km = distanceKm(facts.position.lat, facts.position.lon, site.lat, site.lon);
        if (minutes <= (age?.value ?? Infinity) && km > reach.value) {
            found.push({ code: 'distance', action: reach.action, value: km, limit: reach.value, extra: minutes });
        }
    }
    if (vehicle?.fuel && request.fuel && vehicle.fuel !== request.fuel) {
        found.push({ code: 'fuel', action: 'warn', text: request.fuel });
    }
    const assigned = data.assignments.some((a) => a.cardId === ask.cardId &&
        a.vehicleId === request.vehicleId &&
        a.driverId === request.driverId &&
        isValidAt(a, ask.at));
    if (!assigned)
        found.push({ code: 'assignment', action: 'warn' });
    const before = facts.previous.findLast((p) => p.odometer != null)?.odometer;
    if (before != null && request.odometer != null) {
        if (request.odometer < before) {
            found.push({ code: 'odometer', action: 'warn', value: request.odometer, limit: before });
        }
        else if (vehicle?.expectedKmPerL && request.liters > 0) {
            const pct = ((request.odometer - before) / request.liters / vehicle.expectedKmPerL) * 100;
            const min = rule('km_per_l_min_pct');
            const max = rule('km_per_l_max_pct');
            const broken = min && pct < min.value ? min : max && pct > max.value ? max : null;
            if (broken)
                found.push({ code: 'efficiency', action: broken.action, value: pct, limit: broken.value });
        }
    }
}
export function distanceKm(lat1, lon1, lat2, lon2) {
    const rad = Math.PI / 180;
    const a = Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
        Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(a));
}
