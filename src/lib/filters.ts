import { matches } from './search'

/** What a row of a list can be looked for by, and what it can be filtered by. */
export interface Filterable {
  search: (string | undefined)[]
  tags: Record<string, string | string[]>
}

const valuesOf = (row: Filterable, filter: string) => [row.tags[filter] ?? []].flat()

/** The rows that pass every filter chosen. An empty filter lets everything through. */
export const applyFilters = <T extends Filterable>(rows: T[], text: string, chosen: Record<string, string>): T[] =>
  rows.filter(
    (r) => matches(text, ...r.search) && Object.entries(chosen).every(([filter, value]) => !value || valuesOf(r, filter).includes(value)),
  )

/** The options of a filter that really exist in the rows, with how many each one has. */
export function optionsOf(rows: Filterable[], filter: string): { value: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const r of rows) for (const v of new Set(valuesOf(r, filter))) counts.set(v, (counts.get(v) ?? 0) + 1)
  return [...counts].map(([value, count]) => ({ value, count }))
}
