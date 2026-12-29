import type { Fleet } from './types'

export type Company = { name: string } | { count: number }

const CONNECTORS = new Set(['de', 'del', 'da', 'do', 'dos', 'das', 'e', 'y', '&', '-', 'la', 'el'])

/**
 * The company the data belongs to. The files only bring legal names, one per fleet.
 * With several, it takes the words they all start with; if that isn't enough to be a name, it counts them.
 */
export function companyOf(fleets: Pick<Fleet, 'legalEntity'>[]): Company {
  const names = [...new Set(fleets.map((f) => f.legalEntity.trim()).filter(Boolean))]
  if (names.length === 1) return { name: names[0] }

  const [first = [], ...others] = names.map((n) => n.split(/\s+/))
  let size = first.findIndex((word, i) => others.some((o) => o[i]?.toLowerCase() !== word.toLowerCase()))
  if (size < 0) size = first.length
  while (size > 0 && CONNECTORS.has(first[size - 1].toLowerCase())) size--
  // One shared word is often the trade ("Transportes"), not the name.
  return size >= 2 ? { name: first.slice(0, size).join(' ') } : { count: names.length }
}
