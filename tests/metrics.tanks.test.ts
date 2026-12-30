import { expect, test } from 'vitest'
import { buildModel, withWork } from '../src/data/model'
import { ownTankLiters } from '../src/metrics/costs'
import { yardVehicles } from '../src/metrics/spending'
import { allTanks, nextNote, tankMoves, type TankNote, tanks, withTankNotes } from '../src/metrics/tanks'
import { filesIn, read, SAMPLE_DIR } from './helpers'

const { dataset } = read(filesIn(SAMPLE_DIR))

test('Joinville is missing 386.1 liters and Campinas is within the tolerance', () => {
  const [campinas, joinville] = tanks(dataset)
  expect(joinville).toMatchObject({ city: 'Joinville', missing: 386.1, tolerance: 60, problem: true })
  expect(campinas).toMatchObject({ city: 'Campinas', problem: false })
  expect(Math.round((campinas.out + joinville.out) * 10) / 10).toBe(12833.2)
})

test('without a tolerance or a measurement the app does not call it a problem', () => {
  const noRule = { ...dataset, policies: dataset.policies.filter((p) => p.rule !== 'tank_tolerance_liters') }
  expect(tanks(noRule).some((t) => t.problem)).toBe(false)
  expect(tanks({ ...dataset, events: dataset.events.filter((e) => e.type !== 'tank_reading') })).toEqual([])
})

const AT = '2026-03-15T23:00:00-03:00'
const note = (n: Partial<TankNote>, i = 1): TankNote => ({ id: `app-tank-${i}`, siteId: 'T03', kind: 'tank_dispense', at: AT, liters: 100, vehicleId: '', now: true, ...n })
const joinville = (...notes: TankNote[]) => tanks(withTankNotes(dataset, notes))[1]

test('fuel that was not written down on its day explains the difference', () => {
  const fixed = joinville(note({ at: '2026-03-10T00:00:00-03:00', liters: 386.1, now: false }))
  expect(fixed).toMatchObject({ expected: 9214.6, missing: 0, problem: false, current: 9214.6 })
})

test('what happens now does not change the measurement of before, only what there should be', () => {
  const after = joinville(note({ liters: 200 }), note({ kind: 'tank_receipt', liters: 1000 }, 2))
  expect(after).toMatchObject({ missing: 386.1, problem: true, later: 800, current: 10014.6 })
})

test('a new measurement is compared with everything written down before it', () => {
  const measured = joinville(note({ liters: 200 }), note({ kind: 'tank_reading', liters: 9390 }, 2), note({ liters: 50 }, 3))
  expect(measured).toMatchObject({ expected: 9400.7, measured: 9390, missing: 10.7, problem: false, current: 9340 })
  expect(tankMoves(withTankNotes(dataset, [note({ kind: 'tank_reading' })]), 'T03')[0].id).toBe('app-tank-1')
})

test('a tank that was never measured still says what there should be', () => {
  const data = { ...dataset, events: dataset.events.filter((e) => e.type !== 'tank_reading') }
  expect(allTanks(data)[1]).toMatchObject({ capacity: 15000, measured: null, current: 9600.7, problem: false })
  expect(allTanks({ ...data, sites: data.sites.map((s) => ({ ...s, openingLiters: null })) })).toEqual([])
})

test('what is written down counts for the vehicle too, and the files stay the same', () => {
  const model = buildModel(dataset)
  const yard = [...yardVehicles(dataset)][0]
  const before = ownTankLiters(model, model.period).get(yard)!
  const after = withWork(model, [], { values: {}, sites: {} }, undefined, [], [], [note({ vehicleId: yard })])
  expect(ownTankLiters(after, model.period).get(yard)).toBeCloseTo(before + 100, 2)
  expect(ownTankLiters(model, model.period).get(yard)).toBe(before)
  expect(after.period).toEqual(model.period)
  expect([nextNote([]), nextNote([note({}, 3), note({}, 1)])]).toEqual(['app-tank-1', 'app-tank-4'])
})
