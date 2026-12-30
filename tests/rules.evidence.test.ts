import { expect, test } from 'vitest'
import { buildModel, type Purchase } from '../src/data/model'
import { type Evidence, evidenceOf, evidenceOfRequest } from '../src/rules/evidence'
import { submitRequest } from '../src/rules/new-request'
import { filesIn, read, SAMPLE_DIR } from './helpers'

const model = buildModel(read(filesIn(SAMPLE_DIR)).dataset)
const all = model.purchases.map((p) => [p, evidenceOf(model, p)] as const)
const state = (x: Evidence['distance' | 'odometer' | 'price']) => ('missing' in x ? x.missing : x.state)

test('every fill-up shows its location, odometer and price, or says why it is missing', () => {
  const count = (part: keyof Evidence) =>
    all.reduce<Record<string, number>>((c, [, e]) => ({ ...c, [state(e[part])]: (c[state(e[part])] ?? 0) + 1 }), {})
  expect(count('distance')).toEqual({ near: 261, far: 4, old: 9, signal: 38, vehicle: 10 })
  expect(count('odometer')).toEqual({ first: 85, forward: 224, back: 3, request: 10 })
  expect(count('price')).toEqual({ none: 209, same: 109, over: 4 })
})

test('it never says something different from the alerts of the same fill-up', () => {
  const has = (p: Purchase, code: string) => p.review.findings.some((f) => f.code === code)
  for (const [p, e] of all) {
    expect(state(e.distance) === 'far', p.op.id).toBe(has(p, 'distance'))
    expect(state(e.odometer) === 'back', p.op.id).toBe(has(p, 'odometer'))
    expect('extra' in e.price && e.price.extra > 0 ? e.price.extra : null, p.op.id).toBe(p.overcharge?.amount ?? null)
  }
})

test('an odometer that goes back shows both numbers, and no distance driven', () => {
  const { odometer } = evidenceOf(model, model.byId.get('OP010320')!)
  expect(odometer).toMatchObject({ value: 48248, before: { value: 49420 }, km: null, state: 'back' })
})

test('a new request is compared with the one before it, and its price comes from what was asked', () => {
  const p = model.byId.get('OP010317')!
  const form = { cardId: p.op.cardId, vehicleId: 'V109', driverId: 'D109', siteId: p.op.siteId, liters: 100, amount: 620, odometer: 250000, fuel: 'diesel_s10' }
  const first = submitRequest(model, form, [], {})
  const second = submitRequest(model, { ...form, odometer: 250100 }, [first], {})
  const e = evidenceOfRequest(model, second, [first, second])
  expect(evidenceOfRequest(model, first, [first, second]).odometer).toMatchObject({ before: { value: 241811 }, km: 8189 })
  expect(e.odometer).toMatchObject({ before: { value: 250000 }, km: 100 })
  expect(e.price).toMatchObject({ paid: 6.2, from: 'request' })
})

test('without a distance rule or without the station the app does not call it near or far', () => {
  const p = model.byId.get('OP010001')!
  const noRule = { ...model, data: { ...model.data, policies: [] } }
  expect(evidenceOf(noRule, p).distance).toMatchObject({ state: 'no-rule', limit: null })
  const noSite = { ...model, look: { ...model.look, sites: new Map() } }
  expect(evidenceOf(noSite, p)).toMatchObject({ distance: { missing: 'station' }, price: { state: 'none' } })
})
