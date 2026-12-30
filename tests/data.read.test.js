import { expect, test } from 'vitest';
import { readFiles } from '../src/data/read-files';
import { filesIn, SAMPLE_DIR } from './helpers';
const files = filesIn(SAMPLE_DIR);
const edit = (name, change) => files.map((f) => (f.name === name ? { ...f, text: change(f.text) } : f));
test('reads the case folder whole', () => {
    const result = readFiles(files);
    if (!result.ok)
        throw new Error('should read');
    const { fleets, vehicles, cards, assignments, sites, policies } = result.dataset;
    expect([fleets, vehicles, cards, assignments, policies].map((t) => t.length)).toEqual([12, 91, 85, 96, 57]);
    expect(sites.reduce((n, s) => n + s.prices.length, 0)).toBe(38);
    expect(result).toMatchObject({ skipped: [], missingOptional: [], unknownRules: [] });
    // 6,159 lines, 11 of them delivered twice
    expect(result.dataset.events).toHaveLength(6148);
});
test('says which file is missing', () => {
    expect(readFiles(files.filter((f) => f.name !== 'events.jsonl' && f.name !== 'sites.csv'))).toEqual({
        ok: false,
        problems: [
            { kind: 'missing-file', file: 'sites.csv' },
            { kind: 'missing-file', file: 'events.jsonl' },
        ],
    });
});
test('says which column is missing, also inside the events', () => {
    expect(readFiles(edit('credentials.csv', (t) => t.replace('limit_per_fillup_brl', 'limit')))).toEqual({
        ok: false,
        problems: [{ kind: 'missing-column', file: 'credentials.csv', column: 'limit_per_fillup_brl' }],
    });
    expect(readFiles(edit('events.jsonl', (t) => t.replaceAll('"network_ref"', '"ref"')))).toMatchObject({
        ok: false,
        problems: [{ column: 'clearing · data.network_ref' }, { column: 'adjustment · data.network_ref' }],
    });
});
test('goes on without fleet_weeks.csv, with other files, and with files that only have a header', () => {
    const extra = [...files.filter((f) => f.name !== 'fleet_weeks.csv'), { name: 'notes.txt', text: 'x' }];
    expect(readFiles(extra)).toMatchObject({ ok: true, missingOptional: ['fleet_weeks.csv'] });
    expect(readFiles(edit('policies.csv', (t) => t.split('\n')[0]))).toMatchObject({ ok: true });
});
test('skips the rows it cannot read and counts them', () => {
    const broken = edit('vehicles.csv', (t) => t.replace('diesel_s10,480,2.2,131361', 'diesel_s10,mucho,2.2,131361'));
    expect(readFiles(broken)).toMatchObject({ ok: true, skipped: [{ file: 'vehicles.csv', count: 1 }] });
});
test('does not break with files that are not what they say', () => {
    expect(readFiles(edit('events.jsonl', () => 'hello')).ok).toBe(false);
    expect(readFiles(edit('fleets.csv', () => '')).ok).toBe(false);
    expect(readFiles([]).ok).toBe(false);
});
