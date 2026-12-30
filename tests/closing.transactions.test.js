import Papa from 'papaparse';
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { COLUMNS, transactions, transactionsCsv } from '../src/closing/transactions';
import { buildModel, withWork } from '../src/data/model';
import { round2 } from '../src/data/operations';
import { submitRequest } from '../src/rules/new-request';
import { filesIn, read, SAMPLE_DIR } from './helpers';
const model = buildModel(read(filesIn(SAMPLE_DIR)).dataset);
const all = transactions(model, [], model.period);
const words = { column: (c) => c, id: (x) => x, fuel: (x) => x, decision: (x) => x, papers: (x) => [x].flat().join('. ') };
const total = (list) => round2(list.reduce((s, x) => s + (x.charged ?? 0), 0));
test('there is one row per purchase, from the newest to the oldest, and it adds up to the spending', () => {
    expect(all).toHaveLength(model.purchases.length);
    expect(new Set(all.map((x) => x.id)).size).toBe(322);
    expect(total(all)).toBe(277165.74);
    const dates = all.map((x) => Date.parse(x.at));
    expect(dates).toEqual([...dates].sort((a, b) => b - a));
});
test('the fleets and the days split it with nothing missing or repeated', () => {
    const byFleet = model.data.fleets.flatMap((f) => transactions(model, [], model.period, f.id));
    expect([byFleet.length, total(byFleet)]).toEqual([322, 277165.74]);
    const [from, to] = [model.period.from, '2026-03-08'];
    const first = transactions(model, [], { from, to });
    const rest = transactions(model, [], { from: '2026-03-09', to: model.period.to });
    expect(first.length + rest.length).toBe(322);
    expect(first.every((x) => x.at.slice(0, 10) <= to)).toBe(true);
});
test('says how the papers are, and an answer of the Admin changes it', () => {
    const row = (id, list = all) => list.find((x) => x.id === id);
    expect(row('OP010007')).toMatchObject({ papers: ['no-charge'], charged: null });
    expect(row('OP010064').papers).toEqual(['no-documents']);
    for (const p of model.purchases.filter((x) => x.state === 'void')) {
        expect(row(p.op.id)).toMatchObject({ papers: 'none', decision: 'void' });
    }
    const shop = model.purchases.find((p) => p.settled.open.join() === 'shop');
    const reason = { code: 'other', text: 'x' };
    const answer = { purchaseId: shop.op.id, question: 'shop', choice: 'company', reason, at: model.closing, before: shop.labels.papersReasons };
    const after = withWork(model, [answer], { values: {}, sites: {} });
    expect(row(shop.op.id).papers).toEqual(['shop']);
    expect(row(shop.op.id, transactions(after, [], model.period)).papers).toBe('solved');
});
test('a rejected request is in the file too, with nothing charged', () => {
    const card = model.data.cards.find((c) => c.limit != null && model.data.assignments.some((a) => a.cardId === c.id));
    const own = model.data.assignments.find((a) => a.cardId === card.id);
    const form = {
        cardId: card.id, vehicleId: own.vehicleId, driverId: own.driverId, siteId: model.purchases[0].op.siteId,
        liters: 10, amount: card.limit + 1, odometer: null, fuel: 'diesel_s10',
    };
    const list = transactions(model, [submitRequest(model, form, [], {})], model.period);
    expect(list).toHaveLength(323);
    expect(list.find((x) => x.id === 'NUEVO-1')).toMatchObject({ paid: false, decision: 'rejected', papers: 'none', charged: null, fleetId: card.fleetId });
    expect(total(list)).toBe(277165.74);
});
test('the file has every row and column, with plain numbers, and runs no formula', () => {
    const tricky = { ...all[0], driver: '=1+1', station: 'A; "B", C', city: '-2' };
    const rows = Papa.parse(transactionsCsv([tricky, ...all.slice(1)], words)).data;
    expect(rows).toHaveLength(323);
    expect(rows.every((r) => r.length === COLUMNS.length)).toBe(true);
    const first = Object.fromEntries(COLUMNS.map((c, i) => [c, rows[1][i]]));
    expect(first).toMatchObject({ driver: "'=1+1", station: 'A; "B", C', city: "'-2", amount: String(all[0].amount) });
    expect(round2(rows.slice(1).reduce((s, r) => s + Number(r[COLUMNS.indexOf('charged')]), 0))).toBe(277165.74);
});
test('works with another folder: the purchase its system declined says so', () => {
    const dir = new URL('./fixtures/second-data/', import.meta.url);
    const other = buildModel(read(readdirSync(dir).map((name) => ({ name, text: readFileSync(new URL(name, dir), 'utf8') }))).dataset);
    const list = transactions(other, [], other.period);
    expect([list.length, total(list)]).toEqual([13, 11105]);
    expect(list.filter((x) => !x.paid).map((x) => [x.id, x.decision])).toEqual([['B4', 'rejected']]);
});
