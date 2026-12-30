import { time } from '../data/operations';
import { inForceOn, isValidAt } from '../rules/assignments';
import { distanceKm } from '../rules/decide';
import { fuelItems, fuelOf } from '../rules/prices';
/** A location counts if it is this close to the station and this recent */
const NEAR_KM = 0.5;
const RECENT_MINUTES = 60;
/** Fewer requests than these say nothing about who uses the card */
const ENOUGH_USES = 2;
export function suggestVehicle(op, operations, look, positions) {
    const day = op.at.slice(0, 10);
    const assigned = look.data.assignments.filter((a) => a.cardId === op.cardId && inForceOn(a, day) && look.vehicles.has(a.vehicleId));
    if (!assigned.length)
        return null;
    const of = (a) => ({ vehicleId: a.vehicleId, driverId: a.driverId, driverName: a.driverName });
    const site = look.sites.get(op.siteId);
    if (site?.lat != null && site.lon != null) {
        const near = assigned.flatMap((a) => {
            const position = positions.lastBefore(a.vehicleId, op.at);
            if (!position)
                return [];
            const minutes = (time(op.at) - time(position.at)) / 6e4;
            const km = distanceKm(position.lat, position.lon, site.lat, site.lon);
            return minutes <= RECENT_MINUTES && km <= NEAR_KM ? [{ a, minutes, km }] : [];
        });
        if (new Set(near.map((n) => n.a.vehicleId)).size === 1) {
            const [{ a, minutes, km }] = near;
            return { ...of(a), why: 'gps', level: 'high', meters: Math.round(km * 1000), minutes: Math.round(minutes) };
        }
    }
    const [line] = fuelItems(op);
    const ruledOut = (a) => {
        if (!isValidAt(a, op.at))
            return 'shift';
        const uses = look.vehicles.get(a.vehicleId).fuel;
        return line && uses && fuelOf(line.name, uses) !== uses ? 'fuel' : null;
    };
    const left = assigned.filter((a) => !ruledOut(a));
    const others = assigned.flatMap((a) => {
        const why = ruledOut(a);
        return why ? [{ vehicleId: a.vehicleId, driverName: a.driverName, why }] : [];
    });
    if (left.length === 1 && others.length)
        return { ...of(left[0]), why: 'ruled-out', level: 'high', others };
    const requests = operations.filter((o) => o.cardId === op.cardId && o.request);
    const users = new Set(requests.map((o) => o.request.vehicleId));
    const usual = left.find((a) => users.has(a.vehicleId));
    if (!usual || users.size > 1 || requests.length < ENOUGH_USES)
        return null;
    const other = operations.find((o) => o.at.slice(0, 10) === day && o.cardId !== op.cardId &&
        left.some((a) => a.vehicleId !== usual.vehicleId && a.vehicleId === o.request?.vehicleId));
    return {
        ...of(usual), why: 'history', level: 'medium', uses: requests.length,
        ...(other && {
            elsewhere: {
                driverName: left.find((a) => a.vehicleId === other.request.vehicleId).driverName, cardId: other.cardId, purchaseId: other.id,
            },
        }),
    };
}
