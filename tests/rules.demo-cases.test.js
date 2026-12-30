import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { buildModel } from '../src/data/model';
import { CASES, findDemoCases, groupOf, runCase } from '../src/rules/demo-cases';
import { stationsFor } from '../src/rules/new-request';
import { fleetsWithRules, rulesOf } from '../src/rules/overview';
import { filesIn, read, SAMPLE_DIR } from './helpers';
const second = new URL('./fixtures/second-data/', import.meta.url);
/** The files of the example without any purchase: only the vehicles moving. */
const withoutPurchases = filesIn(SAMPLE_DIR).map((f) => f.name !== 'events.jsonl'
    ? f
    : { ...f, text: f.text.split('\n').filter((l) => l.trim() && JSON.parse(l).type === 'telematics').join('\n') });
const models = {
    sample: buildModel(read(filesIn(SAMPLE_DIR)).dataset),
    empty: buildModel(read(withoutPurchases).dataset),
    second: buildModel(read(readdirSync(second).map((name) => ({ name, text: readFileSync(new URL(name, second), 'utf8') }))).dataset),
};
test('the nine cases exist in the example, and also without any purchase', () => {
    expect(models.empty.purchases).toHaveLength(0);
    for (const model of [models.sample, models.empty])
        expect(findDemoCases(model).map((c) => c.code)).toEqual([...CASES]);
    // Little data: only the cases it has.
    expect(findDemoCases(models.second).length).toBeLessThan(CASES.length);
});
test('with any data, each case gets the answer it announces and shows only that problem', () => {
    for (const model of Object.values(models)) {
        for (const c of findDemoCases(model)) {
            const { made, request } = runCase(model, c, [], {});
            const { outcome, findings } = request.decision;
            expect(outcome === 'rejected', c.code).toBe(groupOf(c.code) !== 'approved');
            expect(findings.map((f) => f.code), c.code).toEqual(c.code === 'approved' || c.code === 'expired-price' ? [] : [c.code]);
            expect(made.map((r) => r.decision.outcome)).toEqual(c.earlier.map(() => 'approved'));
        }
    }
});
test('the cases do not get in each other\'s way: another driver, vehicle and card in each one', () => {
    for (const model of Object.values(models)) {
        const cases = findDemoCases(model);
        for (const who of ['driverId', 'vehicleId', 'cardId']) {
            expect(new Set(cases.map((c) => c.form[who])).size).toBe(cases.length);
        }
    }
});
test('the third fill-up comes after two from the same day, far enough from each other', () => {
    for (const model of [models.sample, models.empty]) {
        const { earlier } = findDemoCases(model).find((c) => c.code === 'fillups-per-day');
        expect(earlier).toHaveLength(2);
        expect(earlier.every((e) => e.at.slice(0, 10) === model.closing.slice(0, 10) && e.at < model.closing)).toBe(true);
    }
});
test('without purchases, a driver first sees the stations of the area where the fleet is', () => {
    const { near, rest } = stationsFor(models.empty, 'C143', 'diesel_s10');
    expect(near.map((s) => s.id)).toEqual(['S031', 'S032', 'S033', 'S034']);
    expect(rest).toHaveLength(16);
});
test('the rules screen shows the values each fleet has in the files', () => {
    const { sample } = models;
    expect(fleetsWithRules(sample).map((f) => f.id)).toEqual(['F01', 'F02', 'F03', 'F04', 'F05']);
    const high = fleetsWithRules(sample).map((f) => rulesOf(sample, f.id).find((r) => r.code === 'high-amount'));
    expect(high.map((r) => r?.value)).toEqual([2900, 560, 2900, 560, 2900]);
    expect(high.every((r) => r?.action === 'warn')).toBe(true);
    for (const f of fleetsWithRules(sample))
        expect(rulesOf(sample, f.id).find((r) => r.code === 'fillups-per-day')).toMatchObject({ value: 2, action: 'reject' });
});
