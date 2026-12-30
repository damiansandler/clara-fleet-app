import { expect, test } from 'vitest';
import { entries, entriesCsv } from '../src/closing/entries';
import { giveBack, standing, withExport, withoutIds } from '../src/closing/exports';
import { closingLists } from '../src/closing/pending';
import { transactions } from '../src/closing/transactions';
import { buildModel, withWork } from '../src/data/model';
import { emptyWork, withoutMarks } from '../src/data/storage';
import { filesIn, read, SAMPLE_DIR } from './helpers';
const model = buildModel(read(filesIn(SAMPLE_DIR)).dataset);
const on = (list) => withWork(model, [], { values: {}, sites: {} }, undefined, [], list);
const ready = closingLists(model, model.period).ready;
const made = (file) => ({ at: model.closing, period: model.period, file, text: file });
const first = withExport([], made('one.csv'), ready);
const id = ready[0].op.id;
test('what was exported leaves the list, and the next file is empty', () => {
    const now = on(first);
    expect(closingLists(now, model.period).ready).toEqual([]);
    expect(now.purchases.filter((p) => p.state === 'exported')).toHaveLength(ready.length);
    expect(entries(now, model.period)).toEqual([]);
    expect(first[0]).toMatchObject({ n: 1, count: ready.length, file: 'one.csv' });
    expect(first[0].amount).toBeCloseTo(ready.reduce((s, p) => s + p.amount, 0), 2);
    // What wasn't ready stays where it was, and Reports doesn't change.
    expect(closingLists(now, model.period).review).toHaveLength(closingLists(model, model.period).review.length);
    expect(transactions(now, [], model.period)).toEqual(transactions(model, [], model.period));
});
test('one put back is on the list again, says it was exported before, and goes alone in the next file', () => {
    const back = giveBack(first, 1, id);
    const now = on(back);
    expect(now.byId.get(id)).toMatchObject({ state: 'ready', exported: { n: 1, returned: true } });
    expect(closingLists(now, model.period).ready.map((p) => p.op.id)).toEqual([id]);
    expect(new Set(entries(now, model.period).map((l) => l.purchaseId))).toEqual(new Set([id]));
    expect(standing(back[0])).toHaveLength(ready.length - 1);
    const second = withExport(back, made('two.csv'), closingLists(now, model.period).ready);
    expect(on(second).byId.get(id)).toMatchObject({ state: 'exported', exported: { n: 2, file: 'two.csv', returned: false } });
    expect(second[1]).toMatchObject({ n: 2, count: 1 });
});
test('putting back the whole file leaves the list as it was, and the file can still be downloaded', () => {
    const back = giveBack(first, 1);
    expect(closingLists(on(back), model.period).ready.map((p) => p.op.id)).toEqual(ready.map((p) => p.op.id));
    const csv = (m) => entriesCsv(entries(m, model.period), { columns: [], account: (l) => l.account });
    expect(csv(on(back))).toBe(csv(model));
    expect(back[0]).toMatchObject({ text: 'one.csv', count: ready.length });
});
test('an empty list makes no file', () => {
    expect(withExport(first, made('two.csv'), [])).toBe(first);
});
test('erasing a new request frees its number, without changing what the file had', () => {
    expect(withoutIds(first, [id])[0].ids).not.toContain(id);
    const work = withoutMarks({ ...emptyWork(), exports: first }, [id]);
    expect(work.exports[0]).toMatchObject({ count: ready.length, amount: first[0].amount });
    expect(on(work.exports).byId.get(id)?.state).toBe('ready');
});
