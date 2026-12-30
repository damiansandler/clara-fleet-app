import { expect, test } from 'vitest';
import { mostUrgent, waitsFor } from '../src/closing/pending';
import { buildModel, vehiclesOf } from '../src/data/model';
import { round2 } from '../src/data/operations';
import { cardSpending, litersOf } from '../src/metrics/cards';
import { spending } from '../src/metrics/spending';
import { askException } from '../src/rules/exception';
import { submitRequest } from '../src/rules/new-request';
import { filesIn, read, SAMPLE_DIR } from './helpers';
const model = buildModel(read(filesIn(SAMPLE_DIR)).dataset);
test('tells apart what waits for the charge from what waits for documents', () => {
    const ids = (what) => model.purchases.filter((p) => waitsFor(p) === what).map((p) => p.op.id).sort();
    expect(ids('charge')).toEqual(['OP010007', 'OP010137', 'OP010151']);
    expect(ids('documents')).toEqual(['OP010064', 'OP010103', 'OP010145', 'OP010174']);
    // Together they are everything that waits.
    expect(model.purchases.filter((p) => p.state === 'waiting')).toHaveLength(7);
});
test('the most urgent: the oldest purchases to review, each one with what it is about', () => {
    const list = mostUrgent(model, [], 5);
    const review = model.purchases.filter((p) => p.state === 'review');
    const oldest = [...review].sort((a, b) => Date.parse(a.op.at) - Date.parse(b.op.at)).slice(0, 5);
    expect(list.map((x) => (x.kind === 'authorize' ? x.request.id : x.purchase.op.id))).toEqual(oldest.map((p) => p.op.id));
    for (const x of list) {
        if (x.kind === 'authorize')
            throw new Error('nobody asked');
        expect(x.kind, x.purchase.op.id).toBe(x.purchase.labels.papers === 'mismatch' ? 'papers' : 'vehicle');
    }
});
test('whoever is waiting at a station goes first, and leaves the list when it is answered', () => {
    const card = model.data.cards.find((c) => c.limit != null && model.data.assignments.some((a) => a.cardId === c.id));
    const own = model.data.assignments.find((a) => a.cardId === card.id);
    const form = {
        cardId: card.id, vehicleId: own.vehicleId, driverId: own.driverId, siteId: model.purchases[0].op.siteId,
        liters: 10, amount: card.limit + 1, odometer: null, fuel: model.look.vehicles.get(own.vehicleId).fuel,
    };
    const request = submitRequest(model, form, [], {});
    expect(mostUrgent(model, [request], 5).map((x) => x.kind)).not.toContain('authorize');
    const asked = askException(request, { code: 'other', text: 'x' }, model.closing);
    const list = mostUrgent(model, [asked], 5);
    expect(list).toHaveLength(5);
    expect(list[0]).toEqual({ kind: 'authorize', request: asked });
});
test('the spending of the cards adds up to the spending of the Dashboard', () => {
    const cards = cardSpending(model.purchases);
    const total = spending(model.data, model.purchases.map((p) => p.op), vehiclesOf(model.purchases), model.period).total;
    expect(round2([...cards.values()].reduce((s, x) => s + x, 0))).toBe(total);
    expect(total).toBe(277165.74);
    // What each driver spent with a shared card is part of what was spent with it.
    const [cardId, amount] = [...cards][0];
    const drivers = new Set(model.purchases.map((p) => p.op.request?.driverId));
    const parts = [...drivers].map((d) => cardSpending(model.purchases.filter((p) => p.op.request?.driverId === d)).get(cardId) ?? 0);
    expect(round2(parts.reduce((s, x) => s + x, 0))).toBe(amount);
});
test('the liters come from the receipt, and a cancelled purchase has none', () => {
    const paid = model.purchases.find((p) => p.op.receipt?.liters != null && p.state !== 'void');
    expect(litersOf([paid])).toBe(paid.op.receipt.liters);
    expect(litersOf(model.purchases.filter((p) => p.state === 'void'))).toBe(0);
});
