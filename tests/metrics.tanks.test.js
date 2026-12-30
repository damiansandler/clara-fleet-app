import { expect, test } from 'vitest';
import { tanks } from '../src/metrics/tanks';
import { filesIn, read, SAMPLE_DIR } from './helpers';
const { dataset } = read(filesIn(SAMPLE_DIR));
test('Joinville is missing 386.1 liters and Campinas is within the tolerance', () => {
    const [campinas, joinville] = tanks(dataset);
    expect(joinville).toMatchObject({ city: 'Joinville', missing: 386.1, tolerance: 60, problem: true });
    expect(campinas).toMatchObject({ city: 'Campinas', problem: false });
    expect(Math.round((campinas.out + joinville.out) * 10) / 10).toBe(12833.2);
});
test('without a tolerance or a measurement the app does not call it a problem', () => {
    const noRule = { ...dataset, policies: dataset.policies.filter((p) => p.rule !== 'tank_tolerance_liters') };
    expect(tanks(noRule).some((t) => t.problem)).toBe(false);
    expect(tanks({ ...dataset, events: dataset.events.filter((e) => e.type !== 'tank_reading') })).toEqual([]);
});
