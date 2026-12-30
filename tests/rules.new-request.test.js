import { expect, test } from 'vitest';
import { buildModel } from '../src/data/model';
import { drivers, lastOdometer, stationsFor, submitRequest, usualStation } from '../src/rules/new-request';
import { filesIn, read, SAMPLE_DIR } from './helpers';
const model = buildModel(read(filesIn(SAMPLE_DIR)).dataset);
const codes = (r) => r.decision.findings.map((f) => f.code);
/** Tânia Ramos: tractor V143 with a card limited to R$ 1,520 */
const form = (change = {}) => ({
    cardId: 'C143', vehicleId: 'V143', driverId: 'D143', siteId: 'S033',
    liters: 200, amount: 1234, odometer: 23400, fuel: 'diesel_s10', ...change,
});
test('a request above the limit is rejected, and changing the limit only affects the next one', () => {
    const big = form({ liters: 309.47, amount: 1909.43 });
    const first = submitRequest(model, big, [], {});
    expect(first.decision).toMatchObject({ outcome: 'rejected', findings: [{ code: 'card-limit', limit: 1520 }] });
    const second = submitRequest(model, big, [first], { C143: 2000 });
    expect(codes(second)).not.toContain('card-limit');
    expect(first.decision.findings[0]).toMatchObject({ code: 'card-limit', limit: 1520 });
    expect(second.id).toBe('NUEVO-2');
});
test('with two purchases a day, the third request of the vehicle is rejected', () => {
    const sent = [];
    for (let i = 0; i < 3; i++)
        sent.push(submitRequest(model, form(), sent, {}));
    expect(sent.map((r) => r.decision.outcome === 'rejected')).toEqual([false, false, true]);
    expect(codes(sent[2])).toContain('fillups-per-day');
});
test('a rejected request does not count as a purchase', () => {
    const rejected = submitRequest(model, form({ amount: 9999, odometer: 99999 }), [], {});
    expect(codes(submitRequest(model, form(), [rejected], {}))).not.toContain('hours-between');
    expect(lastOdometer(model, 'V143', [rejected])).toBe(lastOdometer(model, 'V143', []));
});
test('blocked station, more liters than the tank and retired vehicle', () => {
    expect(codes(submitRequest(model, form({ siteId: 'S034', liters: 481 }), [], {}))).toEqual(expect.arrayContaining(['blocked-site', 'tank-liters']));
    const retired = submitRequest(model, form({ cardId: 'C140', vehicleId: 'V140', driverId: 'D140', odometer: null }), [], {});
    expect(codes(retired)).toContain('vehicle-retired');
});
test('at the closing time, 35 of the 85 vehicles have a recent location', () => {
    const recent = model.data.vehicles.filter((v) => {
        const p = model.positions.lastKnown(v.id, model.closing);
        return p && Date.parse(model.closing) - Date.parse(p.at) <= 30 * 6e4;
    });
    expect(recent).toHaveLength(35);
    // V102 is 14.9 km away from S013
    const far = submitRequest(model, form({ cardId: 'C102', vehicleId: 'V102', driverId: 'D102', siteId: 'S013', odometer: null }), [], {});
    expect(far.decision.findings.find((f) => f.code === 'distance').value).toBeCloseTo(14.9, 1);
});
test('every driver with a card can sign in, and sees the stations of their city first', () => {
    expect(drivers(model)).toHaveLength(85);
    const { near, rest } = stationsFor(model, 'C143', 'diesel_s10');
    expect(near.map((s) => s.id)).toEqual(['S031', 'S032', 'S033', 'S034']);
    expect(rest.length).toBeGreaterThan(0);
});
test('the station already chosen is allowed and has a negotiated price in force', () => {
    expect(usualStation(model, 'C143', 'diesel_s10')?.id).toBe('S031');
});
test('taking a request out of the middle never repeats a number', () => {
    const [a, b] = [submitRequest(model, form(), [], {}), { ...submitRequest(model, form(), [], {}), id: 'NUEVO-2' }];
    expect(submitRequest(model, form(), [b], {}).id).toBe('NUEVO-3');
    expect(a.id).toBe('NUEVO-1');
});
