import { expect, test } from 'vitest'
import { buildModel } from '../src/data/model'
import { applyFilters, type Filterable, optionsOf } from '../src/lib/filters'
import { matches } from '../src/lib/search'
import { blockedBy, comparePrices, overcharged, priceState, upcoming } from '../src/rules/stations'
import { filesIn, read, SAMPLE_DIR } from './helpers'

const rows: (Filterable & { id: number })[] = [
  { id: 1, search: ['ABC-1D23', 'Sérgio Esteves'], tags: { state: 'active', only: ['shared', 'no-card'] } },
  { id: 2, search: ['XYZ9K88', undefined], tags: { state: 'retired', only: [] } },
  { id: 3, search: ['QQQ1A11', 'Ana Alves'], tags: { state: 'active' } },
]
const ids = (text: string, chosen: Record<string, string>) => applyFilters(rows, text, chosen).map((r) => r.id)

test('the search ignores accents, capitals, spaces and dashes', () => {
  expect(matches('sergio e', 'Sérgio Esteves')).toBe(true)
  expect(matches('abc1d', 'ABC-1D23')).toBe(true)
  expect(matches('zzz', 'ABC-1D23', undefined)).toBe(false)
  expect(matches('  ', undefined)).toBe(true)
})

test('search and filters are combined, and an empty filter lets everything through', () => {
  expect(ids('', { state: '', only: '' })).toEqual([1, 2, 3])
  expect(ids('', { state: 'active' })).toEqual([1, 3])
  expect(ids('', { only: 'no-card' })).toEqual([1])
  expect(ids('ana', { state: 'active' })).toEqual([3])
  expect(ids('ana', { state: 'retired' })).toEqual([])
})

test('a filter only offers what the rows have', () => {
  expect(optionsOf(rows, 'state')).toEqual([{ value: 'active', count: 2 }, { value: 'retired', count: 1 }])
  expect(optionsOf(rows, 'only').map((o) => o.value)).toEqual(['shared', 'no-card'])
  expect(optionsOf(rows, 'other')).toEqual([])
})

const model = buildModel(read(filesIn(SAMPLE_DIR)).dataset)
const day = model.closing.slice(0, 10)
const stations = model.data.sites.filter((s) => s.type !== 'tank')

test('the 20 stations of the sample: 5 with a negotiated price, 5 expired, 10 without one, 5 blocked', () => {
  const count = (state: string) => [...comparePrices(stations, 'diesel_s10', day).values()].filter((p) => p.state === state).length
  expect([count('agreed'), count('expired'), count('none')]).toEqual([5, 5, 10])
  expect(stations.filter((s) => blockedBy(model, s.id, day).length > 0)).toHaveLength(5)
  expect(priceState(null)).toBe('none')
})

test('what was charged above the negotiated price in the sample', () => {
  expect(overcharged(model.purchases)).toEqual({ count: 4, amount: 101.54 })
  expect(overcharged([])).toEqual({ count: 0, amount: 0 })
})

test('a negotiated price that starts later is announced', () => {
  const site = { ...stations[0], prices: [{ fuel: 'x', list: 5, agreed: 4, agreedFrom: '2099-01-01', agreedTo: null }] } as (typeof stations)[0]
  expect(upcoming(site, 'x', day)?.agreed).toBe(4)
  expect(upcoming(site, 'x', '2099-01-01')).toBeNull()
})
