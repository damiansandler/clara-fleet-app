import { labelOperations } from '../closing/labels';
import { markExported } from '../closing/exports';
import { settle } from '../closing/resolve';
import { withChanges } from '../rules/changes';
import { applyFleetChanges, newAssignment, noFleetChanges } from '../rules/fleet-changes';
import { stageOf } from '../rules/exception';
import { lookup } from '../rules/decide';
import { Positions, reviewOperation, VehicleLog } from '../rules/history';
import { fuelItems, fuelOf, overcharge } from '../rules/prices';
import { buildOperations, dayOf, netCharge, time } from './operations';
export function buildModel(data) {
    const look = lookup(data);
    const operations = buildOperations(data);
    const log = new VehicleLog(operations);
    const positions = new Positions(data.events);
    const labels = labelOperations(operations, look, positions);
    const read = operations.map((op) => {
        const l = labels.get(op.id);
        const declared = op.request?.fuel ?? '';
        const line = fuelItems(op)[0];
        return {
            op,
            labels: l,
            review: reviewOperation(look, op, log, positions),
            overcharge: overcharge(op, look.sites.get(op.siteId), line ? fuelOf(line.name, declared) : declared),
            amount: netCharge(op) ?? op.authorization?.amount ?? op.request?.amount ?? 0,
        };
    });
    const purchases = settled(read, []);
    let from = '';
    let to = '';
    let closing = '';
    for (const e of data.events) {
        const day = dayOf(e.occurredAt);
        if (!from || day < from)
            from = day;
        if (day > to)
            to = day;
        if (!closing || time(e.occurredAt) > time(closing))
            closing = e.occurredAt;
    }
    return {
        data,
        look,
        purchases,
        byId: new Map(purchases.map((p) => [p.op.id, p])),
        log,
        positions,
        period: { from, to },
        closing,
    };
}
function settled(purchases, resolutions) {
    const byId = new Map(purchases.map((p) => [p.op.id, p]));
    return purchases.map((p) => {
        const s = settle(p, byId, resolutions);
        return { ...p, settled: s, state: s.state };
    });
}
/**
 * The model with what was done on top: the requests of the demo already paid, the answers to the purchases to review,
 * what was already exported, and changed rules, vehicles, cards and prices.
 * The decisions of the history were already made with the rules of their day, so they stay the same.
 */
export function withWork(model, resolutions, rules, fleet = noFleetChanges(), requests = [], exported = []) {
    const paid = requests.flatMap((r) => (r.paid ? [{ ...r.paid, stage: stageOf(r) }] : []));
    const all = paid.length ? [...model.purchases, ...paid].sort((a, b) => time(a.op.at) - time(b.op.at)) : model.purchases;
    const purchases = markExported(resolutions.length || paid.length ? settled(all, resolutions) : model.purchases, exported);
    const byId = purchases === model.purchases ? model.byId : new Map(purchases.map((p) => [p.op.id, p]));
    const policies = withChanges(model.data.policies, rules, dayOf(model.closing));
    const assigned = resolutions.flatMap((r) => {
        const request = r.question === 'card' && r.choice === 'assign' && byId.get(r.purchaseId)?.op.request;
        if (!request)
            return [];
        const driver = model.data.assignments.find((a) => a.driverId === request.driverId);
        return [newAssignment({ ...request, driverName: driver?.driverName ?? request.driverId, cardId: byId.get(r.purchaseId).op.cardId, purchaseId: r.purchaseId }, model.closing)];
    });
    const changed = applyFleetChanges(model.data, fleet, assigned);
    const data = policies === model.data.policies ? changed : { ...changed, policies };
    return {
        ...model,
        data,
        look: data === model.data ? model.look : lookup(data),
        purchases,
        byId,
    };
}
export const vehiclesOf = (purchases) => new Map(purchases.map((p) => [p.op.id, p.settled.vehicleId]));
