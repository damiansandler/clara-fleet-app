import { expect, test } from 'vitest'
import { buildModel } from '../src/data/model'
import { type Period, spending } from '../src/metrics/spending'
import { filesIn, read, SAMPLE_DIR } from './helpers'

const model = buildModel(read(filesIn(SAMPLE_DIR)).dataset)
const labels = new Map(model.purchases.map((p) => [p.op.id, p.labels]))
const run = (period: Period, fleet = '') =>
  spending(model.data, model.purchases.map((p) => p.op), labels, period, fleet)
const all = run(model.period)

test('the period comes from the files', () => {
  expect(model.period).toEqual({ from: '2026-03-02', to: '2026-03-15' })
})

test('the three metrics match the PRD', () => {
  expect(all).toMatchObject({ total: 277165.74, charged: 317, shop: 102.91, vehiclesWithPurchases: 85, vehiclesInUse: 85, yardVehicles: 6 })
  expect(all.prices.map((p) => [p.fuel, p.perLiter.toFixed(4), p.purchases])).toEqual([
    ['diesel_s10', '6.0753', 219],
    ['gasoline', '6.2086', 60],
    ['ethanol', '4.2479', 34],
  ])
})

test('from March 9 to 15', () => {
  const week = run({ from: '2026-03-09', to: '2026-03-15' })
  expect(week).toMatchObject({ total: 105242.74, charged: 116, vehiclesWithPurchases: 79, vehiclesInUse: 85 })
  expect(week.prices.map((p) => p.perLiter.toFixed(2))).toEqual(['6.10', '6.23', '4.27'])
})

test('spending over time adds up to the total, and days without purchases are zero', () => {
  expect(all.byDay).toHaveLength(14)
  expect(all.byDay.find((d) => d.day === '2026-03-04')).toEqual({ day: '2026-03-04', amount: 0, accumulated: 66592.38 })
  expect(all.byDay.find((d) => d.day === '2026-03-11')!.amount).toBe(43227.88)
  expect(all.byDay.at(-1)!.accumulated).toBe(277165.74)
})

test('spending by fleet, with the card deciding the fleet', () => {
  expect(all.byFleet.map((f) => [f.id, f.amount, f.purchases])).toEqual([
    ['F01', 87589.52, 69],
    ['F03', 83257.58, 62],
    ['F05', 81439.39, 61],
    ['F02', 12907.56, 61],
    ['F04', 11971.69, 64],
  ])
  expect(all.noVehicle).toBe(10407.91)
  expect(run(model.period, 'F03')).toMatchObject({ total: 83257.58, noVehicle: 4981.42 })
})

test('a day with no purchases gives no price instead of a zero', () => {
  expect(run({ from: '2026-03-04', to: '2026-03-04' })).toMatchObject({ total: 0, purchases: 0, prices: [] })
})
