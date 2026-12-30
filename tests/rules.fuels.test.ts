import { expect, test } from 'vitest'
import { buildModel } from '../src/data/model'
import { runCase, findDemoCases } from '../src/rules/demo-cases'
import { fuelsFor, takes } from '../src/rules/fuels'
import { drivers, submitRequest, usualStation } from '../src/rules/new-request'
import { filesIn, read, SAMPLE_DIR } from './helpers'

/** The case has no flex vehicle, so the ones that use gasoline are turned into flex. */
const files = filesIn(SAMPLE_DIR)
const flex = (word: string) => read(files.map((f) => (f.name === 'vehicles.csv' ? { ...f, text: f.text.replaceAll(',gasoline,', `,${word},`) } : f))).dataset
const original = buildModel(read(files).dataset)
const model = buildModel(flex('flex'))

test('a flex vehicle takes gasoline and ethanol, and nothing else', () => {
  expect(fuelsFor('diesel_s10')).toEqual(['diesel_s10'])
  expect(['gasoline', 'ethanol', 'diesel_s10'].map((f) => takes('flex', f))).toEqual([true, true, false])
  expect(takes('gasoline', 'ethanol')).toBe(false)
  expect(flex('Flex Fuel').vehicles.filter((v) => v.fuel === 'flex')).toHaveLength(16)
})

test('the purchases of a flex vehicle are decided and labeled as with its fuel', () => {
  for (const p of original.purchases) {
    const other = model.byId.get(p.op.id)!
    // The only difference is that a flex vehicle can also take ethanol.
    const without = <T extends { code: string }>(list: T[]) => list.filter((f) => !(f.code === 'fuel' && p.op.request?.fuel === 'ethanol'))
    expect(without(other.review.findings), p.op.id).toEqual(without(p.review.findings))
  }
  const count = (m: typeof model, state: string) => m.purchases.filter((p) => p.state === state).length
  for (const state of ['review', 'waiting', 'ready', 'void']) expect(count(model, state), state).toBe(count(original, state))
})

test('the driver of a flex vehicle can ask for either fuel, and diesel still warns', () => {
  const driver = drivers(model).find((d) => model.look.vehicles.get(d.options[0].vehicleId)!.fuel === 'flex')!
  const { cardId, vehicleId } = driver.options[0]
  const ask = (fuel: string) =>
    submitRequest(model, { cardId, vehicleId, driverId: driver.id, siteId: usualStation(model, cardId, 'gasoline')!.id, liters: 5, amount: 30, odometer: null, fuel }, [], {})
      .decision.findings.map((f) => f.code)
  expect(ask('gasoline')).not.toContain('fuel')
  expect(ask('ethanol')).not.toContain('fuel')
  expect(ask('diesel_s10')).toContain('fuel')
  const cases = findDemoCases(model)
  for (const c of cases) expect(runCase(model, c, [], {}).request.fuel).not.toBe('flex')
})
