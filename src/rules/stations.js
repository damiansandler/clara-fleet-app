import { round2 } from '../data/operations';
import { policiesOn } from './policies';
import { priceOn } from './prices';
export const priceState = (p) => (p?.agreed != null ? 'agreed' : p?.expiredOn ? 'expired' : 'none');
export const fuelsOf = (site) => [...new Set(site.prices.map((p) => p.fuel))];
/** The best deal a station has that day, among its fuels. */
export function stationPrice(site, day) {
    const states = fuelsOf(site).map((fuel) => priceState(priceOn(site, fuel, day)));
    return ['agreed', 'expired'].find((s) => states.includes(s)) ?? 'none';
}
/** The fleets that don't let their drivers use a station. */
export const blockedBy = (model, siteId, day) => model.data.fleets.filter((f) => policiesOn(model.data.policies, f.id, 'blocked_site', day).some((p) => p.value === siteId));
/** What was charged above the negotiated price, in all the purchases given. */
export function overcharged(purchases) {
    const list = purchases.flatMap((p) => p.overcharge ?? []);
    return { count: list.length, amount: round2(list.reduce((s, o) => s + o.amount, 0)) };
}
/** A price that was already agreed and starts later. */
export const upcoming = (site, fuel, day) => site.prices.find((p) => p.fuel === fuel && p.agreed != null && !!p.agreedFrom && p.agreedFrom.slice(0, 10) > day) ?? null;
