import { time } from '../data/operations';
import { decide } from './decide';
/** Positions of each vehicle in order of arrival, to ask what was known at a given moment. */
export class Positions {
    byVehicle = new Map();
    constructor(events) {
        for (const e of events) {
            if (e.type !== 'telematics' || !e.vehicleId)
                continue;
            const entry = {
                known: time(e.availableAt),
                happened: time(e.occurredAt),
                position: { at: e.occurredAt, lat: e.data.lat, lon: e.data.lon },
            };
            const list = this.byVehicle.get(e.vehicleId);
            if (list)
                list.push(entry);
            else
                this.byVehicle.set(e.vehicleId, [entry]);
        }
    }
    /** The most recent position before a moment, even if it arrived later. For looking back, not for deciding. */
    lastBefore(vehicleId, at) {
        const now = time(at);
        let best = null;
        for (const e of this.byVehicle.get(vehicleId) ?? [])
            if (e.happened <= now && (!best || e.happened > best.happened))
                best = e;
        return best?.position ?? null;
    }
    /** The most recent position that had already arrived. */
    lastKnown(vehicleId, at) {
        const now = time(at);
        let best = null;
        for (const e of this.byVehicle.get(vehicleId) ?? []) {
            if (e.known <= now && e.happened <= now && (!best || e.happened > best.happened))
                best = e;
        }
        return best?.position ?? null;
    }
}
/** Purchases of each vehicle, to ask which ones were known before a given moment. */
export class VehicleLog {
    byVehicle = new Map();
    constructor(operations) {
        for (const op of operations) {
            const id = op.request?.vehicleId;
            if (!id)
                continue;
            const list = this.byVehicle.get(id);
            if (list)
                list.push(op);
            else
                this.byVehicle.set(id, [op]);
        }
    }
    before(vehicleId, at, exceptId = '') {
        const now = time(at);
        return (this.byVehicle.get(vehicleId) ?? [])
            .filter((op) => op.id !== exceptId && time(op.at) <= now && time(op.request.availableAt) <= now)
            .filter((op) => !op.authorization || op.authorization.approved)
            .map((op) => ({
            at: op.at,
            odometer: op.request.odometer,
            cancelled: !!op.reversal && time(op.reversal.at) <= now,
        }));
    }
}
/** Runs the rules over a purchase of the history, with only what was known when the network answered. */
export function reviewOperation(look, op, log, positions) {
    const at = op.authorization?.at ?? op.at;
    const known = op.request && time(op.request.availableAt) <= time(at) ? op.request : null;
    return decide(look, {
        at,
        cardId: op.cardId,
        siteId: op.siteId,
        amount: op.authorization?.amount ?? op.request?.amount ?? op.clearing?.amount ?? 0,
        request: known,
        late: !known && !!op.request,
    }, {
        limits: {},
        previous: known ? log.before(known.vehicleId, at, op.id) : [],
        position: known ? positions.lastKnown(known.vehicleId, at) : null,
    });
}
