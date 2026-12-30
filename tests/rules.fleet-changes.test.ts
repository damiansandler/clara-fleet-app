import { expect, test } from 'vitest'
import { buildModel, withWork } from '../src/data/model'
import { drivers, submitRequest } from '../src/rules/new-request'
import { type FleetChanges, noFleetChanges, pricesWith, withPrice } from '../src/rules/fleet-changes'
import { priceOn } from '../src/rules/prices'
import { filesIn, read, SAMPLE_DIR } from './helpers'

const model = buildModel(read(filesIn(SAMPLE_DIR)).dataset)
const today = model.closing.slice(0, 10)
const none = { values: {}, sites: {} }
const why = { reason: { code: 'other', text: 'x' }, at: model.closing }
const changed = (c: Partial<FleetChanges>) => withWork(model, [], none, { ...noFleetChanges(), ...c })

/** An ordinary request, approved with the data as it came */
const driver = drivers(model).find((d) => model.look.vehicles.get(d.options[0].vehicleId)!.status === 'active')!
const { vehicleId, cardId } = driver.options[0]
const { fuel } = model.look.vehicles.get(vehicleId)!
const siteId = model.data.sites.find((s) => s.type !== 'tank' && priceOn(s, fuel, today)?.agreed != null)!.id
const ask = (m: typeof model) =>
  submitRequest(m, { cardId, vehicleId, driverId: driver.id, siteId, liters: 10, amount: 60, odometer: null, fuel }, [], {}).decision.findings
    .filter((f) => f.action === 'reject').map((f) => f.code)

test('a retired vehicle or a blocked card rejects new requests, and going back allows them', () => {
  expect(ask(model)).toEqual([])
  expect(ask(changed({ vehicles: { [vehicleId]: { retiredOn: today, ...why } } }))).toEqual(['vehicle-retired'])
  expect(ask(changed({ vehicles: { [vehicleId]: { retiredOn: null, ...why } } }))).toEqual([])
  expect(ask(changed({ cards: { [cardId]: { blocked: true, ...why } } }))).toEqual(['card-blocked'])
  expect(ask(changed({ cards: { [cardId]: { blocked: false, ...why } } }))).toEqual([])
})

test('nothing of what was already bought changes', () => {
  const m = changed({
    vehicles: { [vehicleId]: { retiredOn: '2026-01-01', ...why } },
    cards: { [cardId]: { blocked: true, ...why } },
    stations: { [siteId]: [{ fuel, agreed: 0.01, from: today, to: null }] },
  })
  expect(m.purchases).toEqual(model.purchases)
})

const prices = [{ fuel: 'diesel', list: 6, agreed: 5.5, agreedFrom: '2026-01-01', agreedTo: '2026-12-31' }]
const site = (changes: Parameters<typeof pricesWith>[1]) => ({ ...model.data.sites[0], prices: pricesWith(prices, changes) })

test('a new price applies from the day chosen, and until then the old one stays', () => {
  const s = site([{ fuel: 'diesel', agreed: 5, from: '2026-04-01', to: '2026-06-30' }])
  expect(priceOn(s, 'diesel', '2026-03-31')).toMatchObject({ list: 6, agreed: 5.5, agreedUntil: '2026-03-31' })
  expect(priceOn(s, 'diesel', '2026-04-01')).toMatchObject({ list: 6, agreed: 5, agreedUntil: '2026-06-30' })
  // When it ends, the old one doesn't come back.
  expect(priceOn(s, 'diesel', '2026-07-01')).toMatchObject({ list: 6, agreed: null, expiredOn: '2026-06-30' })
})

test('adds and removes a fuel, with one change per fuel', () => {
  const added = withPrice([], { fuel: 'ethanol', agreed: 4, from: '2026-03-15', to: null })
  expect(priceOn(site(added), 'ethanol', '2026-03-15')).toMatchObject({ list: null, agreed: 4 })
  const removed = withPrice(added, { fuel: 'diesel', removed: true })
  expect(site(removed).prices.map((p) => p.fuel)).toEqual(['ethanol'])
  expect(withPrice(removed, { fuel: 'diesel', agreed: 5, from: '2026-03-15', to: null })).toHaveLength(2)
})
