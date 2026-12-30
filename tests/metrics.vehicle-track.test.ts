import { expect, test } from 'vitest'
import { buildModel } from '../src/data/model'
import { trackOf } from '../src/metrics/vehicle-track'
import { filesIn, read, SAMPLE_DIR } from './helpers'

const files = filesIn(SAMPLE_DIR)
const model = buildModel(read(files).dataset)
const of = (id: string, m = model) => trackOf(m, id, m.purchases.filter((p) => p.settled.vehicleId === id))

test('the last odometer, what was driven since the start of the data and the closest station to the last signal', () => {
  const { odometer, driven, place } = of('V109')
  expect(odometer).toMatchObject({ value: 241811 })
  const opening = model.look.vehicles.get('V109')!.openingOdometer!
  expect(driven).toEqual({ km: 241811 - opening, from: opening, opening: true })
  const last = model.positions.lastBefore('V109', model.closing)
  expect(place?.at).toBe(last?.at)
  if (place) expect(place.near!.km).toBeGreaterThanOrEqual(0)
})

test('the alerts of all the vehicles are the ones of their fill-ups', () => {
  const count: Record<string, number> = {}
  for (const v of model.data.vehicles) for (const a of of(v.id).alerts) for (const w of a.what) count[w] = (count[w] ?? 0) + 1
  expect(count).toEqual({ far: 4, goesBack: 3, over: 4 })
})

test('a last odometer lower than the first one gives no distance, and a vehicle without fill-ups has nothing', () => {
  for (const v of model.data.vehicles) {
    const { odometer, driven } = of(v.id)
    if (!odometer) expect(driven).toBeNull()
    else if (driven && odometer.value < driven.from) expect(driven.km).toBeNull()
    else if (driven) expect(driven.km).toBe(odometer.value - driven.from)
  }
  const none = trackOf(model, 'V-none', [])
  expect(none).toEqual({ odometer: null, driven: null, place: null, alerts: [] })
})
