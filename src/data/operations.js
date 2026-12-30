const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const str = (v) => (v == null ? '' : String(v));
export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const dayOf = (iso) => iso.slice(0, 10);
export const time = (iso) => Date.parse(iso);
const TYPES = ['fillup_request', 'authorization', 'clearing', 'adjustment', 'reversal', 'receipt', 'fiscal_doc'];
export function buildOperations(data) {
    const cardFleet = new Map(data.cards.map((c) => [c.id, c.fleetId]));
    const groups = new Map();
    for (const e of data.events) {
        if (!e.operationId || !TYPES.includes(e.type))
            continue;
        const group = groups.get(e.operationId);
        if (group)
            group.push(e);
        else
            groups.set(e.operationId, [e]);
    }
    return [...groups].map(([id, events]) => build(id, events, cardFleet)).sort((a, b) => time(a.at) - time(b.at));
}
function build(id, events, cardFleet) {
    const ofType = (type) => events.filter((e) => e.type === type);
    const [request] = ofType('fillup_request');
    const [authorization] = ofType('authorization');
    const [reversal] = ofType('reversal');
    const [receipt] = ofType('receipt');
    const [invoice] = ofType('fiscal_doc');
    // The network can send the same charge twice with the same reference. It counts once.
    const clearings = ofType('clearing');
    const charges = uniqueBy(clearings, (e) => str(e.data.network_ref) || e.id);
    const adjustments = uniqueBy(ofType('adjustment'), (e) => str(e.data.network_ref) || e.id);
    const first = authorization ?? request ?? events[0];
    const cardId = events.find((e) => e.cardId)?.cardId ?? '';
    return {
        id,
        at: first.occurredAt,
        cardId,
        fleetId: cardFleet.get(cardId) ?? events.find((e) => e.fleetId)?.fleetId ?? '',
        siteId: events.find((e) => e.siteId)?.siteId ?? '',
        request: request
            ? {
                at: request.occurredAt,
                availableAt: request.availableAt,
                channel: request.source,
                vehicleId: request.vehicleId,
                driverId: request.driverId,
                liters: num(request.data.liters),
                amount: num(request.data.amount_brl),
                fuel: str(request.data.fuel_type),
                odometer: num(request.data.odometer_km),
                category: str(request.data.category),
            }
            : null,
        authorization: authorization
            ? {
                at: authorization.occurredAt,
                amount: num(authorization.data.amount_brl),
                approved: str(authorization.data.result) === 'approved',
            }
            : null,
        clearing: charges.length
            ? {
                at: charges[0].occurredAt,
                amount: round2(charges.reduce((s, e) => s + num(e.data.amount_brl), 0)),
                deliveries: 1 + clearings.length - charges.length,
            }
            : null,
        adjustments: adjustments.map((e) => ({ at: e.occurredAt, amount: num(e.data.amount_brl) })),
        reversal: reversal ? { at: reversal.occurredAt } : null,
        receipt: receipt
            ? {
                at: receipt.occurredAt,
                availableAt: receipt.availableAt,
                fiscalKey: str(receipt.data.fiscal_key),
                plate: str(receipt.data.plate),
                liters: num(receipt.data.liters),
                amount: num(receipt.data.amount_brl),
                items: items(receipt.data.items),
            }
            : null,
        invoice: invoice
            ? { at: invoice.occurredAt, fiscalKey: str(invoice.data.fiscal_key), amount: num(invoice.data.amount_brl) }
            : null,
    };
}
function items(value) {
    if (!Array.isArray(value))
        return [];
    return value.flatMap((i) => {
        const amount = num(i?.amount_brl);
        return amount == null ? [] : [{ name: str(i.name), category: str(i.category), liters: num(i.liters), amount }];
    });
}
function uniqueBy(list, key) {
    return [...new Map([...list].reverse().map((x) => [key(x), x])).values()].reverse();
}
/** Charge plus adjustments. Null when it was cancelled or hasn't been charged yet. */
export const netCharge = (op) => op.clearing && !op.reversal
    ? round2(op.clearing.amount + op.adjustments.reduce((s, a) => s + a.amount, 0))
    : null;
