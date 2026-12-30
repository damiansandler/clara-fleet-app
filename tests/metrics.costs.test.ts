import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { buildModel, vehiclesOf, withWork } from '../src/data/model'
import { round2 } from '../src/data/operations'
import { byVehicle, chosen, costOf, costRows, costsCsv, driverCost, expenses, ownTankLiters } from '../src/metrics/costs'
import { spending } from '../src/metrics/spending'
import { filesIn, read, SAMPLE_DIR } from './helpers'

const model = buildModel(read(filesIn(SAMPLE_DIR)).dataset)
const all = expenses(model)
const dir = new URL('./fixtures/second-data/', import.meta.url)
const reason = { code: 'other', text: '' } as never

test('fuel, workshop and tolls add up to what the files say, and the fuel is the spending of the Dashboard', () => {
  expect(costOf(all)).toEqual({ fuel: 277165.74, shop: 39621.58, toll: 2789.1, total: 319576.42 })
  const { total } = spending(model.data, model.purchases.map((p) => p.op), vehiclesOf(model.purchases), model.period)
  expect(costOf(all).fuel).toBe(total)
  expect([all.filter((x) => x.kind === 'shop').length, all.filter((x) => x.kind === 'toll').length]).toEqual([22, 110])
})

test('a vehicle has its three parts, and each one has its date', () => {
  const own = byVehicle(all).get('V109')!
  expect(costOf(own)).toEqual({ fuel: 6808.91, shop: 2803.48, toll: 22.4, total: 9634.79 })
  expect(own.filter((x) => x.kind !== 'fuel').map((x) => [x.kind, x.at.slice(0, 10), x.detail.slice(0, 5)])).toEqual([
    ['shop', '2026-03-11', 'tires'], ['toll', '2026-03-13', expect.any(String)], ['toll', '2026-03-13', expect.any(String)],
  ])
  expect(byVehicle(all).size).toBe(85)
})

test('what has no vehicle keeps its own line, and moves to the vehicle once the Admin answers', () => {
  const none = all.filter((x) => !x.vehicleId)
  expect([none.length, costOf(none).total]).toEqual([10, 10407.91])
  expect(all.filter((x) => x.doubt)).toHaveLength(5)
  const [first] = none
  const answered = withWork(model, [{ purchaseId: first.id, question: 'vehicle', vehicleId: 'V109', reason, at: model.closing, before: [] }], { values: {}, sites: {} })
  const after = expenses(answered)
  expect(costOf(after.filter((x) => !x.vehicleId)).total).toBe(round2(10407.91 - first.amount))
  expect(costOf(byVehicle(after).get('V109')!).total).toBe(round2(9634.79 + first.amount))
  expect(costOf(after).total).toBe(319576.42)
})

test('the workshop and tolls of the vehicle are not added to what the driver asked for', () => {
  const { fuel, vehicle } = driverCost(model, 'D109')
  expect(fuel).toBe(6808.91)
  expect(costOf(vehicle)).toEqual({ fuel: 0, shop: 2803.48, toll: 22.4, total: 2825.88 })
  const drivers = [...new Set(model.data.assignments.map((a) => a.driverId))]
  const rest = drivers.map((d) => costOf(driverCost(model, d).vehicle).total).reduce((s, x) => s + x, 0)
  expect(round2(rest)).toBe(round2(39621.58 + 2789.1))
})

test('the dates and the fleet narrow it down, and the fleets add up to the total', () => {
  const day = { from: '2026-03-11', to: '2026-03-11' }
  expect(chosen(all, day).every((x) => x.at.startsWith('2026-03-11'))).toBe(true)
  const fleets = [...new Set(all.map((x) => x.fleetId))]
  expect(round2(fleets.reduce((s, f) => s + costOf(chosen(all, model.period, f)).total, 0))).toBe(319576.42)
  expect(costRows(model, { from: '2030-01-01', to: '2030-01-02' })).toEqual([])
})

test('the file has a row per vehicle, the most expensive first, and ends with what has no vehicle', () => {
  const rows = costRows(model, model.period)
  expect(rows[0]).toMatchObject({ plate: 'RBN9E63', driver: 'Diego Farias', total: 9634.79 })
  expect(round2(rows.reduce((s, r) => s + r.total, 0))).toBe(319576.42)
  expect(rows.at(-1)).toMatchObject({ vehicleId: null, total: 10407.91 })
  // The yard tractors only have liters: nobody knows what that fuel cost.
  const yard = rows.filter((r) => r.vehicleId && !r.total)
  expect(yard).toHaveLength(6)
  expect(round2(yard.reduce((s, r) => s + r.tank!, 0))).toBe(round2([...ownTankLiters(model, model.period).values()].reduce((s, x) => s + x, 0)))
  const lines = costsCsv(rows, { column: (c) => c, none: 'No vehicle yet' }).split('\r\n')
  expect(lines).toHaveLength(93)
  expect(lines[1]).toContain('6808.91,2803.48,22.4,9634.79')
  expect(lines.at(-1)).toMatch(/^No vehicle yet,/)
})

test('other files without workshop or tolls work the same', () => {
  const other = buildModel(read(readdirSync(dir).map((name) => ({ name, text: readFileSync(new URL(name, dir), 'utf8') }))).dataset)
  const cost = costOf(expenses(other))
  expect(cost).toMatchObject({ shop: 0, toll: 0, total: cost.fuel })
  // An amount that isn't a number can't be added.
  const broken = buildModel({ ...model.data, events: model.data.events.map((e) => (e.type === 'toll' ? { ...e, data: { amount_brl: 'x' } } : e)) })
  expect(costOf(expenses(broken)).toll).toBe(0)
})

test('tolls and workshop with the numbers between quotes cost the same, and a file without them is still good', () => {
  const change = (edit: (data: Record<string, unknown>) => void) =>
    buildModel(read(filesIn(SAMPLE_DIR).map((f) => (f.name.endsWith('.csv') ? f : {
      ...f,
      text: f.text.trim().split('\n').map((l) => {
        const e = JSON.parse(l)
        if (e.type === 'toll' || e.type === 'maintenance') edit(e.data)
        return JSON.stringify(e)
      }).join('\n'),
    }))).dataset)
  const quoted = change((d) => {
    for (const k of ['amount_brl', 'parts_brl', 'labor_brl']) if (k in d) d[k] = String(d[k]).replace('.', ',')
  })
  expect(costOf(expenses(quoted))).toEqual(costOf(all))
  const without = change((d) => ['amount_brl', 'parts_brl', 'labor_brl'].forEach((k) => delete d[k]))
  expect(costOf(expenses(without))).toMatchObject({ fuel: 277165.74, shop: 0, toll: 0 })
})
