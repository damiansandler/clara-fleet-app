import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { buildModel, vehiclesOf } from '../src/data/model';
import { entries } from '../src/closing/entries';
import { round2 } from '../src/data/operations';
import { spending } from '../src/metrics/spending';
import { tanks } from '../src/metrics/tanks';
import { read } from './helpers';
/**
 * A second, invented dataset: other fleets, codes, dates, time offset, rules and assignments.
 * The expected results were worked out by hand from the cases written into the files.
 */
const dir = new URL('./fixtures/second-data/', import.meta.url);
const result = read(readdirSync(dir).map((name) => ({ name: `folder/${name}`, text: readFileSync(new URL(name, dir), 'utf8') })));
const model = buildModel(result.dataset);
test('reads another folder and says what it left out', () => {
    expect(result.skipped).toEqual([
        { file: 'vehicles.csv', count: 1 },
        { file: 'events.jsonl', count: 1 },
    ]);
    expect(result.missingOptional).toEqual(['fleet_weeks.csv']);
    expect(result.unknownRules).toEqual(['weekend_fueling']);
    expect(model.period).toEqual({ from: '2027-05-10', to: '2027-05-14' });
});
test('decides with the rules of that folder', () => {
    const got = Object.fromEntries(model.purchases.map((p) => [p.op.id, [p.review.outcome, ...p.review.findings.map((f) => f.code)].join(' ')]));
    expect(got).toEqual({
        A1: 'approved',
        A2: 'approved-with-alert fillups-per-day',
        A3: 'rejected tank-liters',
        A4: 'approved-with-alert assignment',
        A5: 'approved',
        A6: 'rejected card-blocked fillups-per-day',
        B1: 'approved-with-alert blocked-site',
        B2: 'rejected hours-between',
        B3: 'rejected blocked-site',
        B4: 'rejected card-limit',
        B5: 'approved-with-alert no-request',
        B6: 'rejected vehicle-retired',
        B7: 'approved-with-alert distance',
    });
});
test('labels and spending of that folder', () => {
    const states = Object.fromEntries(model.purchases.map((p) => [p.op.id, p.state]));
    expect(states).toEqual({
        A1: 'ready', A2: 'ready', A3: 'ready', A4: 'review', A5: 'ready', A6: 'ready',
        B1: 'ready', B2: 'ready', B3: 'review', B4: 'void', B5: 'ready', B6: 'review', B7: 'waiting',
    });
    expect(model.byId.get('B5').labels.vehicleId).toBe('TRK1');
    expect(model.byId.get('B3').labels.difference).toBe(50);
    expect(model.byId.get('A3').overcharge.amount).toBe(22.5);
    const s = spending(model.data, model.purchases.map((p) => p.op), vehiclesOf(model.purchases), model.period);
    // 705 in NORTE and 10,400 in SUR-9. The declined purchase isn't spending.
    expect(s).toMatchObject({ total: 11105, charged: 12, vehiclesWithPurchases: 4, vehiclesInUse: 4, noVehicle: 0 });
    expect(s.byFleet.map((f) => [f.id, f.amount])).toEqual([['SUR-9', 10400], ['NORTE', 705]]);
});
test('the closing works with that folder: every entry adds up to zero, and it has no tanks', () => {
    const lines = entries(model, model.period);
    const ids = new Set(lines.map((l) => l.purchaseId));
    expect(ids).toEqual(new Set(model.purchases.filter((p) => p.state === 'ready').map((p) => p.op.id)));
    for (const id of ids)
        expect(round2(lines.filter((l) => l.purchaseId === id).reduce((s, l) => s + l.amount, 0)) + 0, id).toBe(0);
    expect(lines[0]).toMatchObject({ costCenter: 'CC-1' });
    expect(tanks(model.data)).toEqual([]);
});
