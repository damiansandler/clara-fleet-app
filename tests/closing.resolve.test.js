import { expect, test } from 'vitest';
import { ACCOUNTS, entries, entriesCsv, entriesOf } from '../src/closing/entries';
import { claims } from '../src/closing/claims';
import { closingLists, daysWaiting } from '../src/closing/pending';
import { invoiceFits, withInvoiceOwner, withResolution } from '../src/closing/resolve';
import { buildModel, vehiclesOf, withWork } from '../src/data/model';
import { round2 } from '../src/data/operations';
import { spending } from '../src/metrics/spending';
import { filesIn, read, SAMPLE_DIR } from './helpers';
const model = buildModel(read(filesIn(SAMPLE_DIR)).dataset);
const none = { values: {}, sites: {} };
const answer = (purchaseId, a) => ({
    ...a, purchaseId, reason: { code: 'other', text: 'prueba' }, at: model.closing, before: [],
});
const withAnswers = (...list) => withWork(model, list.reduce(withResolution, []), none);
const lines = (m, id) => entriesOf(m, m.byId.get(id)).map((l) => [l.account, l.amount]);
const sumOf = (list) => round2(list.reduce((s, l) => s + l.amount, 0)) + 0;
const accounts = { columns: ['a'], account: () => '' };
/** An answer for everything that can be asked, so the whole file can be checked. */
function answerAll(m) {
    let list = [];
    let now = m;
    for (let turn = 0; turn < 5; turn++) {
        for (const p of now.purchases) {
            const [question] = p.settled.open;
            if (!question)
                continue;
            const a = question === 'vehicle' ? { question, vehicleId: p.settled.vehicleId ?? p.labels.candidates[0].vehicleId }
                : question === 'repeated-invoice' ? { question, choice: invoiceFits(p, m.byId) ? 'mine' : 'other' }
                    : question === 'card' ? { question, choice: 'once' }
                        : question === 'amount' ? { question, choice: 'claim' }
                            : { question, choice: 'driver' };
            list = withResolution(list, answer(p.op.id, a));
        }
        now = withWork(m, list, none);
    }
    return now;
}
test('the entries of every purchase add up to zero, and match what was charged', () => {
    for (const m of [model, answerAll(model)]) {
        const all = entries(m, m.period);
        const ready = m.purchases.filter((p) => p.state === 'ready');
        expect(new Set(all.map((l) => l.purchaseId))).toEqual(new Set(ready.map((p) => p.op.id)));
        for (const p of ready) {
            const own = all.filter((l) => l.purchaseId === p.op.id);
            expect(sumOf(own), p.op.id).toBe(0);
            expect(sumOf(own.filter((l) => l.account === 'credit')), p.op.id).toBe(-p.amount);
        }
    }
});
test('answering everything leaves no purchase to review: 311 ready and 9 waiting', () => {
    const m = answerAll(model);
    const count = (state) => m.purchases.filter((p) => p.state === state).length;
    // The two purchases that showed an invoice of another one now wait for their own.
    expect([count('review'), count('ready'), count('waiting'), count('void')]).toEqual([0, 311, 9, 2]);
});
test('OP010250 is not exported until its vehicle is resolved', () => {
    const inFile = (m) => entries(m, m.period).some((l) => l.purchaseId === 'OP010250');
    expect(inFile(model)).toBe(false);
    const m = withAnswers(answer('OP010250', { question: 'vehicle', vehicleId: 'V140' }));
    expect(m.byId.get('OP010250').state).toBe('ready');
    expect(inFile(m)).toBe(true);
    // What the data said is still there.
    expect(m.byId.get('OP010250').labels.vehicle).toBe('doubt');
});
test('a difference goes to its own account and the debt is always what was charged', () => {
    const claim = withAnswers(answer('OP010034', { question: 'amount', choice: 'claim' }));
    expect(lines(claim, 'OP010034')).toEqual([['fuel', 144.3], ['claim', 39.76], ['credit', -184.06]]);
    const accept = withAnswers(answer('OP010034', { question: 'amount', choice: 'accept' }));
    expect(lines(accept, 'OP010034')).toEqual([['fuel', 144.3], ['no-invoice', 39.76], ['credit', -184.06]]);
    const company = withAnswers(answer('OP010135', { question: 'shop', choice: 'company' }));
    expect(lines(company, 'OP010135')).toEqual([['fuel', 1417.62], ['shop', 38.61], ['credit', -1456.23]]);
    const driver = withAnswers(answer('OP010135', { question: 'shop', choice: 'driver' }));
    expect(lines(driver, 'OP010135')).toEqual([['fuel', 1417.62], ['driver', 38.61], ['credit', -1456.23]]);
});
test('an adjustment has its own lines', () => {
    const adjusted = model.purchases.filter((p) => p.state === 'ready' && p.op.adjustments.length);
    expect(adjusted.length).toBeGreaterThan(0);
    for (const p of adjusted) {
        const own = entriesOf(model, p);
        expect(own.filter((l) => l.adjustment)).toHaveLength(2 * p.op.adjustments.length);
        expect(sumOf(own.filter((l) => l.adjustment))).toBe(0);
    }
});
test('a repeated invoice is confirmed in one purchase, and it fits only OP010056', () => {
    const group = ['OP010056', 'OP010169', 'OP010270'];
    expect(group.map((id) => invoiceFits(model.byId.get(id), model.byId))).toEqual([true, false, false]);
    const record = { reason: { code: 'same-amount' }, at: model.closing, before: [] };
    // One answer settles the three: the other two wait for their own invoice.
    const first = withInvoiceOwner([], group, 'OP010056', record);
    const states = (list) => group.map((id) => withWork(model, list, none).byId.get(id).state);
    expect(states(first)).toEqual(['ready', 'waiting', 'waiting']);
    // Another answer replaces it whole, and it can be from none of them.
    expect(states(withInvoiceOwner(first, group, 'OP010270', record))).toEqual(['waiting', 'waiting', 'review']);
    expect(states(withInvoiceOwner(first, group, null, record))).toEqual(['waiting', 'waiting', 'waiting']);
});
test('confirming an invoice with another amount asks about the difference', () => {
    const mine = answer('OP010169', { question: 'repeated-invoice', choice: 'mine' });
    const m = withAnswers(mine);
    expect(m.byId.get('OP010169')).toMatchObject({ state: 'review', settled: { open: ['amount'], difference: 24.49 } });
    const done = withAnswers(mine, answer('OP010169', { question: 'amount', choice: 'claim' }));
    expect(lines(done, 'OP010169')).toEqual([['fuel', 1184.76], ['claim', 24.49], ['credit', -1209.25]]);
});
test('a claimed difference stays on the list until the station gives it back', () => {
    const m = withAnswers(answer('OP010084', { question: 'amount', choice: 'claim' }), answer('OP010034', { question: 'amount', choice: 'claim' }));
    expect(claims(model, [])).toEqual([]);
    expect(claims(m, []).map((c) => [c.purchase.op.id, c.amount, c.days, c.returned])).toEqual([
        ['OP010034', 39.76, 13, false], ['OP010084', 74.18, 12, false],
    ]);
    expect(claims(m, ['OP010034']).map((c) => c.returned)).toEqual([true, false]);
    expect(claims(withAnswers(answer('OP010034', { question: 'amount', choice: 'accept' })), [])).toEqual([]);
});
test('the card of another driver: any of the three answers leaves it ready, and assigning it lets them use it', () => {
    const { op } = model.byId.get('OP010273');
    const has = (m) => m.data.assignments.some((a) => a.cardId === op.cardId && a.driverId === op.request.driverId);
    for (const choice of ['once', 'assign', 'wrong']) {
        const m = withAnswers(answer('OP010273', { question: 'card', choice }));
        expect(m.byId.get('OP010273').state).toBe('ready');
        expect(has(m)).toBe(choice === 'assign');
    }
});
test('with another vehicle, the cost moves to it and the total stays the same', () => {
    const run = (m) => spending(m.data, m.purchases.map((p) => p.op), vehiclesOf(m.purchases), m.period);
    const before = run(model);
    const after = run(withAnswers(answer('OP010240', { question: 'vehicle', vehicleId: 'V160' })));
    expect(after.total).toBe(before.total);
    expect(round2(before.noVehicle - after.noVehicle)).toBe(253.95);
    const of = (s) => s.byVehicle.find((v) => v.id === 'V160')?.amount ?? 0;
    expect(round2(of(after) - of(before))).toBe(253.95);
});
test('the file follows the period and says how many ready purchases were left out', () => {
    const period = { from: '2026-03-09', to: '2026-03-15' };
    const lists = closingLists(model, period);
    expect([lists.review.length, lists.waiting.length, lists.ready.length + lists.readyOutside]).toEqual([25, 7, 288]);
    expect(new Set(entries(model, period).map((l) => l.purchaseId)).size).toBe(lists.ready.length);
    expect(daysWaiting('2026-03-11T06:30:00-03:00', model.closing)).toBe(4);
});
test('each line says the company, and marks the vehicles of another one', () => {
    const all = entries(model, model.period);
    expect(all.every((l) => l.legalEntity && l.costCenter && l.plate && l.invoiceKey)).toBe(true);
    expect([...new Set(all.filter((l) => l.vehicleEntity).map((l) => l.purchaseId))]).toEqual(['OP010032', 'OP010049']);
});
test('the CSV has one row per line, and text can not become a formula', () => {
    const m = { ...model, data: { ...model.data, fleets: model.data.fleets.map((f) => ({ ...f, legalEntity: '=1+1' })) } };
    const all = entries(m, model.period).slice(0, 2);
    const csv = entriesCsv(all, accounts).split('\r\n');
    expect(csv).toHaveLength(3);
    expect(csv[1]).toContain("'=1+1");
    expect(csv[1]).toContain(ACCOUNTS.fuel);
    expect(csv[2]).toContain(`,${all[1].amount.toFixed(2)},`);
});
