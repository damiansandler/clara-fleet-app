import { inForceOn } from './assignments';
import { decide, distanceKm } from './decide';
import { canPay } from './exception';
import { actionOf, numericRule, policiesOn } from './policies';
import { priceOn } from './prices';
export function submitRequest(model, form, earlier, limits, at = model.closing) {
    const position = model.positions.lastKnown(form.vehicleId, at);
    const decision = decide(model.look, {
        at,
        cardId: form.cardId,
        siteId: form.siteId,
        amount: form.amount,
        request: { ...form, category: 'fuel' },
    }, {
        limits,
        previous: knownPurchases(model, form.vehicleId, earlier, at),
        position,
    });
    const fleetId = model.look.cards.get(form.cardId)?.fleetId ?? '';
    const rule = (name) => numericRule(model.look.data.policies, fleetId, name, at.slice(0, 10))?.value;
    const minutes = position ? (Date.parse(at) - Date.parse(position.at)) / 6e4 : Infinity;
    const noLocation = rule('max_station_distance_km') != null && (!position || minutes > (rule('max_signal_age_min') ?? Infinity));
    return { ...form, id: nextId(earlier), at, decision, noLocation };
}
/** How the id of a request starts. It tells it apart from the purchases of the files. */
export const NEW = 'NUEVO-';
/** One more than the highest: a test can be taken out of the middle. */
const nextId = (requests) => `${NEW}${Math.max(0, ...requests.map((r) => Number(r.id.slice(NEW.length)) || 0)) + 1}`;
/** History first, then the requests of the demo that could be paid. A rejected one never became a purchase. */
function knownPurchases(model, vehicleId, earlier, at = model.closing) {
    return [
        ...model.log.before(vehicleId, at),
        ...earlier
            .filter((r) => r.vehicleId === vehicleId && canPay(r))
            .map((r) => ({ at: r.at, odometer: r.odometer, cancelled: false })),
    ];
}
export const lastOdometer = (model, vehicleId, earlier) => knownPurchases(model, vehicleId, earlier).findLast((p) => p.odometer != null)?.odometer ??
    model.look.vehicles.get(vehicleId)?.openingOdometer ??
    null;
/** Who can sign in as Driver: anyone with an assignment on the closing day. */
export function drivers(model) {
    const byId = new Map();
    for (const a of model.data.assignments) {
        if (!model.look.cards.has(a.cardId) || !model.look.vehicles.has(a.vehicleId))
            continue;
        if (!inForceOn(a, model.closing.slice(0, 10)))
            continue;
        const driver = byId.get(a.driverId) ?? { id: a.driverId, name: a.driverName, options: [] };
        if (!driver.options.some((o) => o.cardId === a.cardId && o.vehicleId === a.vehicleId)) {
            driver.options.push({ cardId: a.cardId, vehicleId: a.vehicleId });
        }
        byId.set(a.driverId, driver);
    }
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}
/**
 * Stations that sell that fuel. First, those of the cities where the card was already used. If it's new, its fleet's.
 * Without any purchase yet, those of the cities where the vehicles of the fleet are.
 */
export function stationsFor(model, cardId, fuel) {
    const selling = model.data.sites.filter((s) => s.type !== 'tank' && s.prices.some((p) => p.fuel === fuel));
    const fleetId = model.look.cards.get(cardId)?.fleetId;
    const citiesOf = (test) => 
    // Those paid in the demo don't count: the station offered would change after paying.
    new Set(model.purchases.filter((p) => !p.stage && test(p)).map((p) => model.look.sites.get(p.op.siteId)?.city));
    const inCities = (cities) => selling.filter((s) => cities.has(s.city));
    let near = inCities(citiesOf((p) => p.op.cardId === cardId));
    if (!near.length)
        near = inCities(citiesOf((p) => p.op.fleetId === fleetId));
    if (!near.length)
        near = inCities(citiesOfVehicles(model, fleetId, selling));
    return near.length ? { near, rest: selling.filter((s) => !near.includes(s)) } : { near: selling, rest: [] };
}
/** The city of the closest station to the last location of each vehicle of the fleet. */
function citiesOfVehicles(model, fleetId, sites) {
    const placed = sites.flatMap((s) => (s.lat != null && s.lon != null ? [{ city: s.city, lat: s.lat, lon: s.lon }] : []));
    const cities = new Set();
    if (!placed.length)
        return cities;
    for (const v of model.data.vehicles) {
        const at = v.fleetId === fleetId && model.positions.lastBefore(v.id, model.closing);
        if (!at)
            continue;
        const away = (s) => distanceKm(at.lat, at.lon, s.lat, s.lon);
        cities.add(placed.reduce((best, s) => (away(s) < away(best) ? s : best)).city);
    }
    return cities;
}
/** The one shown already chosen: allowed, with a negotiated price if there is one, and the cheapest. */
export function usualStation(model, cardId, fuel) {
    const today = model.closing.slice(0, 10);
    const blocked = blockedSites(model, cardId);
    const { near, rest } = stationsFor(model, cardId, fuel);
    const rank = (s) => {
        const p = priceOn(s, fuel, today);
        return [Number(blocked.has(s.id)), Number(p?.agreed == null), p?.agreed ?? p?.list ?? Infinity];
    };
    const best = (list) => list.map((s) => ({ s, r: rank(s) })).sort((a, b) => a.r[0] - b.r[0] || a.r[1] - b.r[1] || (a.r[2] < b.r[2] ? -1 : a.r[2] > b.r[2] ? 1 : 0))[0]?.s;
    return best(near) ?? best(rest);
}
/** Stations the fleet of the card doesn't allow today. */
export const blockedSites = (model, cardId) => new Set(policiesOn(model.data.policies, model.look.cards.get(cardId)?.fleetId ?? '', 'blocked_site', model.closing.slice(0, 10))
    .filter((p) => actionOf(p) === 'reject')
    .map((p) => p.value));
