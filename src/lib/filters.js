import { matches } from './search';
const valuesOf = (row, filter) => [row.tags[filter] ?? []].flat();
/** The rows that pass every filter chosen. An empty filter lets everything through. */
export const applyFilters = (rows, text, chosen) => rows.filter((r) => matches(text, ...r.search) && Object.entries(chosen).every(([filter, value]) => !value || valuesOf(r, filter).includes(value)));
/** The options of a filter that really exist in the rows, with how many each one has. */
export function optionsOf(rows, filter) {
    const counts = new Map();
    for (const r of rows)
        for (const v of new Set(valuesOf(r, filter)))
            counts.set(v, (counts.get(v) ?? 0) + 1);
    return [...counts].map(([value, count]) => ({ value, count }));
}
