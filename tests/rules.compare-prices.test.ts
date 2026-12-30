import { expect, test } from 'vitest'
import type { Site } from '../src/data/types'
import { comparePrices } from '../src/rules/stations'

const site = (id: string, city: string, list: number | null, agreed: number | null = null, agreedTo = '2026-12-31') =>
  ({ id, name: id, city, type: 'station', prices: [{ fuel: 'diesel', list, agreed, agreedFrom: agreed == null ? null : '2026-01-01', agreedTo: agreed == null ? null : agreedTo }] }) as unknown as Site
const at = (sites: Site[]) => comparePrices(sites, 'diesel', '2026-03-15')

test('each station is compared with the others of its city, by what is really paid', () => {
  const all = at([site('a', 'X', 6.15, 5.93), site('b', 'X', 6.3, 6.12, '2026-03-05'), site('c', 'X', 6.2), site('d', 'Y', 5)])
  expect(all.get('a')).toMatchObject({ pays: 5.93, saving: 0.22, place: 'cheapest', extra: 0, state: 'agreed', until: '2026-12-31' })
  // An expired price is no longer paid, so there is no saving
  expect(all.get('b')).toMatchObject({ pays: 6.3, saving: null, place: 'dearest', extra: 0.37, state: 'expired', until: '2026-03-05' })
  expect(all.get('c')).toMatchObject({ pays: 6.2, place: 'middle', extra: 0.27, state: 'none' })
  expect(all.get('d')).toMatchObject({ place: 'only', extra: 0 })
})

test('two stations with the lowest price are both the cheapest, and equal prices are not ranked', () => {
  const tied = at([site('a', 'X', 6), site('b', 'X', 6), site('c', 'X', 7)])
  expect([...tied.values()].map((p) => p.place)).toEqual(['cheapest', 'cheapest', 'dearest'])
  expect([...at([site('a', 'X', 6), site('b', 'X', 6)]).values()].map((p) => p.place)).toEqual(['same', 'same'])
})

test('a station without a price is not ranked, and a negotiated price above the list is not a saving', () => {
  const all = at([site('a', 'X', null), site('b', 'X', 6, 6.5), site('c', 'X', 6.2)])
  expect(all.get('a')).toMatchObject({ pays: null, place: null, saving: null })
  expect(all.get('b')).toMatchObject({ pays: 6.5, saving: null, place: 'dearest' })
  expect(comparePrices([site('a', 'X', 6)], 'ethanol', '2026-03-15').size).toBe(0)
})
