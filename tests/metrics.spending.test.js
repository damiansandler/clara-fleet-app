import { expect, test } from 'vitest';
import { buildModel, vehiclesOf } from '../src/data/model';
import { spending, stepOf, steps } from '../src/metrics/spending';
import { filesIn, read, SAMPLE_DIR } from './helpers';
const model = buildModel(read(filesIn(SAMPLE_DIR)).dataset);
const run = (period, fleet = '') => spending(model.data, model.purchases.map((p) => p.op), vehiclesOf(model.purchases), period, fleet);
const all = run(model.period);
test('the period comes from the files', () => {
    expect(model.period).toEqual({ from: '2026-03-02', to: '2026-03-15' });
});
test('the three metrics match the PRD', () => {
    expect(all).toMatchObject({ total: 277165.74, charged: 317, shop: 102.91, vehiclesWithPurchases: 85, vehiclesInUse: 85, yardVehicles: 6 });
    expect(all.prices.map((p) => [p.fuel, p.perLiter.toFixed(4), p.purchases])).toEqual([
        ['diesel_s10', '6.0753', 219],
        ['gasoline', '6.2086', 60],
        ['ethanol', '4.2479', 34],
    ]);
});
test('from March 9 to 15', () => {
    const week = run({ from: '2026-03-09', to: '2026-03-15' });
    expect(week).toMatchObject({ total: 105242.74, charged: 116, vehiclesWithPurchases: 79, vehiclesInUse: 85 });
    expect(week.prices.map((p) => p.perLiter.toFixed(2))).toEqual(['6.10', '6.23', '4.27']);
});
test('spending over time adds up to the total, and days without purchases are zero', () => {
    expect(all.overTime).toHaveLength(14);
    expect(all.overTime.find((d) => d.from === '2026-03-04')).toEqual({ from: '2026-03-04', to: '2026-03-04', amount: 0, accumulated: 66592.38 });
    expect(all.overTime.find((d) => d.from === '2026-03-11').amount).toBe(43227.88);
    expect(all.overTime.at(-1).accumulated).toBe(277165.74);
});
test('spending by fleet, with the card deciding the fleet', () => {
    expect(all.byFleet.map((f) => [f.id, f.amount, f.purchases])).toEqual([
        ['F01', 87589.52, 69],
        ['F03', 83257.58, 62],
        ['F05', 81439.39, 61],
        ['F02', 12907.56, 61],
        ['F04', 11971.69, 64],
    ]);
    expect(all.noVehicle).toBe(10407.91);
    expect(run(model.period, 'F03')).toMatchObject({ total: 83257.58, noVehicle: 4981.42 });
});
test('a day with no purchases gives no price instead of a zero', () => {
    expect(run({ from: '2026-03-04', to: '2026-03-04' })).toMatchObject({ total: 0, purchases: 0, prices: [] });
});
test('the chart goes by day up to two months, by week up to six, and by month after that', () => {
    expect(stepOf({ from: '2026-07-01', to: '2026-08-31' })).toBe('day');
    expect(stepOf({ from: '2026-07-01', to: '2026-09-01' })).toBe('week');
    expect(stepOf({ from: '2026-07-01', to: '2026-12-31' })).toBe('week');
    expect(stepOf({ from: '2026-01-01', to: '2026-12-31' })).toBe('month');
    expect(steps({ from: '2026-01-15', to: '2027-02-10' }, 'month')).toHaveLength(14);
    // Weeks start on Monday and don't go past the dates chosen
    expect(steps({ from: '2026-12-30', to: '2027-01-12' }, 'week')).toEqual([
        { from: '2026-12-30', to: '2027-01-03' }, { from: '2027-01-04', to: '2027-01-10' }, { from: '2027-01-11', to: '2027-01-12' },
    ]);
});
test('grouping by week or month keeps the same total', () => {
    for (const step of ['week', 'month']) {
        const sum = steps(model.period, step).reduce((s, p) => s + run(p).total, 0);
        expect(sum).toBeCloseTo(277165.74, 2);
    }
});
test('any dates can be chosen: the chart keeps to those with data, and outside them there is nothing', () => {
    const years = { from: '2000-01-01', to: '2099-12-31' };
    const wide = spending(model.data, model.purchases.map((p) => p.op), vehiclesOf(model.purchases), years, '', model.period);
    expect(wide).toMatchObject({ total: 277165.74, step: 'day', overTime: all.overTime });
    const away = spending(model.data, model.purchases.map((p) => p.op), vehiclesOf(model.purchases), { from: '2026-04-01', to: '2026-04-30' }, '', model.period);
    expect(away).toMatchObject({ total: 0, charged: 0, overTime: [] });
});
