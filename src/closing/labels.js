import { dayOf, netCharge, round2 } from '../data/operations';
import { isValidAt } from '../rules/assignments';
import { isRetiredOn } from '../rules/decide';
import { fuelItems, fuelOf } from '../rules/prices';
import { suggestVehicle } from './suggest';
const cleanPlate = (plate) => plate.toUpperCase().replace(/[^A-Z0-9]/g, '');
const same = (a, b) => Math.abs(a - b) < 0.005;
export function labelOperations(operations, look, positions) {
    const byInvoice = new Map();
    for (const op of operations) {
        const key = op.receipt?.fiscalKey || op.invoice?.fiscalKey;
        if (!key || op.reversal)
            continue;
        byInvoice.set(key, [...(byInvoice.get(key) ?? []), op.id]);
    }
    const byPlate = new Map(look.data.vehicles.map((v) => [cleanPlate(v.plate), v.id]));
    return new Map(operations.map((op) => {
        const key = op.receipt?.fiscalKey || op.invoice?.fiscalKey;
        const sharedWith = ((key && byInvoice.get(key)) || []).filter((id) => id !== op.id);
        const suggest = () => suggestVehicle(op, operations, look, positions);
        return [op.id, { ...papers(op, sharedWith), ...vehicle(op, look, byPlate, suggest) }];
    }));
}
function papers(op, shared) {
    const base = { papersReasons: [], difference: 0, shopAmount: 0, sharedWith: [] };
    if (op.reversal || (op.authorization && !op.authorization.approved && !op.clearing)) {
        return { ...base, papers: 'void' };
    }
    const charged = netCharge(op);
    if (charged == null)
        return { ...base, papers: 'waiting', papersReasons: ['no-charge'] };
    // A repeated invoice has to be settled by a person, even if its own never arrives.
    if (!shared.length && (!op.receipt || !op.invoice)) {
        return { ...base, papers: 'waiting', papersReasons: ['no-documents'] };
    }
    const reasons = [];
    const shopAmount = round2((op.receipt?.items ?? [])
        .filter((i) => i.category && i.category !== 'fuel')
        .reduce((s, i) => s + i.amount, 0));
    const receipt = op.receipt?.amount ?? charged;
    const invoice = op.invoice?.amount ?? charged;
    // With a repeated invoice, the amounts can't be compared: that invoice may belong to another purchase.
    if (shared.length)
        reasons.push('repeated-invoice');
    else if (!same(charged, receipt) || !same(charged, invoice))
        reasons.push('amount');
    if (shopAmount > 0)
        reasons.push('shop');
    return {
        papers: reasons.length ? 'mismatch' : 'match',
        papersReasons: reasons,
        difference: round2(charged - (same(charged, receipt) ? invoice : receipt)),
        shopAmount,
        sharedWith: shared,
    };
}
function vehicle(op, look, byPlate, suggest) {
    const plate = cleanPlate(op.receipt?.plate ?? '');
    const candidates = op.request
        ? []
        : look.data.assignments
            .filter((a) => a.cardId === op.cardId && isValidAt(a, op.at))
            .map((a) => ({ vehicleId: a.vehicleId, driverName: a.driverName }));
    const result = (vehicleId, reasons) => ({
        vehicle: reasons.length ? 'doubt' : 'confirmed',
        vehicleReasons: reasons,
        vehicleId,
        candidates,
        suggestion: null,
        fuelNote: null,
        card: null,
    });
    if (!op.request) {
        const found = plate ? byPlate.get(plate) : undefined;
        if (!found)
            return { ...result(null, ['no-request']), suggestion: suggest() };
        const v = look.vehicles.get(found);
        return result(found, isRetiredOn(v, dayOf(op.at)) ? ['retired'] : []);
    }
    const { vehicleId, driverId, fuel } = op.request;
    const v = look.vehicles.get(vehicleId);
    const reasons = [];
    if (v && plate && plate !== cleanPlate(v.plate))
        reasons.push('plate');
    if (v && isRetiredOn(v, dayOf(op.at)))
        reasons.push('retired');
    const assigned = look.data.assignments.some((a) => a.cardId === op.cardId && a.vehicleId === vehicleId && a.driverId === driverId && isValidAt(a, op.at));
    const owners = look.data.assignments.filter((a) => a.cardId === op.cardId && a.driverId !== driverId && isValidAt(a, op.at));
    // The receipt weighs more than what was written in the request: it says what came out of the pump.
    const [line] = fuelItems(op);
    const poured = v?.fuel && line ? fuelOf(line.name, v.fuel) : '';
    const askedOther = !!v?.fuel && !!fuel && v.fuel !== fuel;
    const confirmed = askedOther && poured === v.fuel && !!plate && plate === cleanPlate(v.plate);
    if (poured && poured !== v?.fuel)
        reasons.push('receipt-fuel');
    else if (askedOther && !confirmed)
        reasons.push('fuel');
    return {
        ...result(vehicleId || null, reasons),
        fuelNote: confirmed ? { asked: fuel, receipt: poured } : null,
        card: assigned ? null : { owners: [...new Set(owners.map((a) => a.driverName))] },
    };
}
