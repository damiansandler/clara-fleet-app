import 'fake-indexeddb/auto';
import { expect, test } from 'vitest';
import { emptyWork, hasWork, load, replaceAll, saveWork } from '../src/data/storage';
import { filesIn, read, SAMPLE_DIR } from './helpers';
test('replacing the data deletes the requests and the limits that were changed', async () => {
    expect(await load()).toEqual({ dataset: null, work: emptyWork(), persistent: true });
    await saveWork({ ...emptyWork(), limits: { C1: 2000 } });
    expect((await load()).work.limits).toEqual({ C1: 2000 });
    const { dataset } = read(filesIn(SAMPLE_DIR));
    await replaceAll(dataset);
    expect(await load()).toEqual({ dataset, work: emptyWork(), persistent: true });
    await replaceAll(null);
    expect((await load()).dataset).toBeNull();
});
test('knows if there is something to erase, whatever it is', () => {
    const none = emptyWork();
    expect(hasWork(none)).toBe(false);
    expect(hasWork({ ...none, reviewed: ['OP1'] })).toBe(true);
    expect(hasWork({ ...none, rules: { values: {}, sites: { a: true } } })).toBe(true);
    expect(hasWork({ ...none, limits: { a: 1 } })).toBe(true);
    expect(hasWork({ ...none, receiptAsks: ['OP1'] })).toBe(true);
    expect(hasWork({ ...none, driverAsks: ['OP1'] })).toBe(true);
    expect(hasWork({ ...none, refunds: ['OP1'] })).toBe(true);
    expect(hasWork({ ...none, exports: [{ n: 1, at: '', period: { from: '', to: '' }, count: 1, amount: 1, file: '', text: '', ids: ['OP1'], returned: [] }] })).toBe(true);
    expect(hasWork({ ...none, fleet: { ...none.fleet, stations: { S1: [{ fuel: 'x', removed: true }] } } })).toBe(true);
});
