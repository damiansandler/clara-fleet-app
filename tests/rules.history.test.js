import { expect, test } from 'vitest';
import { buildModel } from '../src/data/model';
import { filesIn, read, SAMPLE_DIR } from './helpers';
/** Control numbers of the PRD, appendices C and F. Only this file and its neighbors know the case data. */
const model = buildModel(read(filesIn(SAMPLE_DIR)).dataset);
const count = (values) => values.reduce((m, v) => ({ ...m, [v]: (m[v] ?? 0) + 1 }), {});
const codes = (outcome) => count(model.purchases.filter((p) => p.review.outcome === outcome).flatMap((p) => p.review.findings.map((f) => f.code)));
test('the 322 purchases give 269 approved, 35 with an alert and 18 rejected', () => {
    expect(count(model.purchases.map((p) => p.review.outcome))).toEqual({
        approved: 269,
        'approved-with-alert': 35,
        rejected: 18,
    });
});
test('the 18 rejections have the reasons listed in the PRD', () => {
    expect(codes('rejected')).toMatchObject({
        'tank-liters': 3,
        'blocked-site': 3,
        'fillups-per-day': 1,
        'card-limit': 5,
        category: 2,
        'card-blocked': 2,
        'vehicle-retired': 2,
    });
});
test('the 35 alerts add up to 39 reasons, and four purchases have two', () => {
    expect(codes('approved-with-alert')).toEqual({
        fuel: 2,
        assignment: 2,
        efficiency: 10,
        distance: 4,
        'hours-between': 2,
        'high-amount': 2,
        odometer: 3,
        'no-request': 10,
        'late-request': 4,
    });
    const two = model.purchases.filter((p) => p.review.outcome === 'approved-with-alert' && p.review.findings.length > 1);
    expect(two.map((p) => p.op.id)).toEqual(['OP010238', 'OP010253', 'OP010282', 'OP010296']);
});
test('the demo cases of the PRD', () => {
    const finding = (id) => model.byId.get(id).review.findings[0];
    expect(finding('OP010286')).toMatchObject({ code: 'tank-liters', value: 56.64, limit: 48 });
    expect(finding('OP010159')).toMatchObject({ code: 'card-limit', value: 1909.43, limit: 1520 });
    expect(finding('OP010320')).toMatchObject({ code: 'odometer', value: 48248, limit: 49420 });
    expect(finding('OP010290').code).toBe('late-request');
});
test('four purchases were charged above the negotiated price, R$ 101.54 in total', () => {
    const over = model.purchases.filter((p) => p.overcharge);
    expect(over).toHaveLength(4);
    expect(over.reduce((s, p) => s + p.overcharge.amount, 0)).toBeCloseTo(101.54, 2);
    expect(model.byId.get('OP010144').overcharge.amount).toBe(48.69);
});
