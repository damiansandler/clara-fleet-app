import { expect, test } from 'vitest'
import { buildModel, vehiclesOf } from '../src/data/model'
import { readFiles } from '../src/data/read-files'
import { spending } from '../src/metrics/spending'
import { filesIn, read, SAMPLE_DIR } from './helpers'

/** Files made on purpose to break the app or to make it count wrong. What can't be right is left out, and it says so. */
const files = filesIn(SAMPLE_DIR)
type Raw = { event_id: string; type: string; operation_id: string; occurred_at: string; data: Record<string, unknown> }
const change = (file: string, how: (text: string) => string) => files.map((f) => (f.name === file ? { ...f, text: how(f.text) } : f))
const lines = files.find((f) => f.name === 'events.jsonl')!.text.trim().split('\n').map((l) => JSON.parse(l) as Raw)
const charge = lines.find((e) => e.type === 'clearing')!
const swap = (next: Partial<Raw>) => lines.map((e) => (e === charge ? { ...e, ...next } : e))
const events = (list: unknown[]) => change('events.jsonl', () => list.map((e) => JSON.stringify(e)).join('\n'))
const total = (input: typeof files) => {
  const model = buildModel(read(input).dataset)
  return spending(model.data, model.purchases.map((p) => p.op), vehiclesOf(model.purchases), model.period).total
}
const without = Math.round((total(files) - (charge.data.amount_brl as number)) * 100) / 100
const left = (input: typeof files) => read(input).skipped.map((s) => [s.file, s.count, s.first?.column])

test('the files of the case bring nothing of this', () => {
  const { skipped, clashes, unknown } = read(files)
  expect({ skipped, clashes, unknown }).toEqual({ skipped: [], clashes: [], unknown: [] })
})

test('a charge that is negative, huge or without its number is left out, and the total stays right', () => {
  for (const amount_brl of [-50000, 1e12, 1e308]) {
    const bad = events(swap({ data: { ...charge.data, amount_brl } }))
    expect(left(bad)).toEqual([['events.jsonl', 1, 'data.amount_brl']])
    expect(total(bad)).toBe(without)
  }
  const infinite = change('events.jsonl', (t) => t.replace(`"amount_brl": ${charge.data.amount_brl}`, '"amount_brl": 1e999'))
  expect(left(infinite)).toEqual([['events.jsonl', 1, 'data.amount_brl']])
  expect(left(events(swap({ operation_id: '' })))).toEqual([['events.jsonl', 1, 'operation_id']])
})

test('impossible dates are left out instead of stretching the charts', () => {
  const { period } = buildModel(read(files).dataset)
  for (const occurred_at of ['9999-12-31T10:00:00-03:00', '0001-01-01T10:00:00-03:00', '2026-02-30T10:00:00-03:00', '2026-03-05 hello']) {
    const bad = events(swap({ occurred_at }))
    expect(left(bad), occurred_at).toEqual([['events.jsonl', 1, 'occurred_at']])
    expect(buildModel(read(bad).dataset).period).toEqual(period)
  }
})

test('the same charge with two amounts counts once, and it is a contradiction to look at', () => {
  const other = { ...charge, data: { ...charge.data, amount_brl: 99999 } }
  for (const twice of [other, { ...other, event_id: 'ANOTHER' }]) {
    const both = events([...lines, twice])
    expect(read(both).clashes).toEqual([{ file: 'events.jsonl', count: 1 }])
    expect(total(both)).toBe(total(files))
  }
  expect(read(events([...lines, charge])).clashes).toEqual([])
})

test('a vehicle that comes twice with different data is not called a repeated row', () => {
  const result = read(change('vehicles.csv', (t) => `${t.trim()}\n${t.split('\n')[1].replace(/^([^,]*,[^,]*),[^,]*/, '$1,ZZZ9Z99')}`))
  expect(result.clashes).toEqual([{ file: 'vehicles.csv', count: 1 }])
  expect(result.repeated).toEqual([])
})

test('names the types of event it does not know', () => {
  expect(read(events(swap({ type: 'cleering' }))).unknown).toMatchObject([{ kind: 'event', name: 'cleering', count: 1 }])
  expect(total(events(swap({ type: ' Clearing ' })))).toBe(total(files))
})

test('a quote that never closes loses one row and not all the ones below', () => {
  const result = read(change('vehicles.csv', (t) => t.split('\n').map((l, i) => (i === 4 ? `"${l}` : l)).join('\n')))
  expect(result.skipped).toEqual([{ file: 'vehicles.csv', count: 1, first: { line: 5 } }])
  expect(result.dataset.vehicles).toHaveLength(90)
})

test('a column that comes twice is a problem: nobody knows which one is right', () => {
  const twice = change('vehicles.csv', (t) => t.trim().split('\n').map((l, i) => `${l},${i ? 1 : 'tank_liters'}`).join('\n'))
  expect(readFiles(twice)).toEqual({ ok: false, problems: [{ kind: 'repeated-column', file: 'vehicles.csv', column: 'tank_liters' }] })
})

test('limits below zero and places outside the map are left out', () => {
  const cell = (file: string, column: string, value: string) =>
    change(file, (t) => {
      const [head, first, ...rest] = t.split('\n')
      const cells = first.split(',')
      cells[head.trim().split(',').indexOf(column)] = value
      return [head, cells.join(','), ...rest].join('\n')
    })
  expect(left(cell('vehicles.csv', 'tank_liters', '-400'))).toEqual([['vehicles.csv', 1, 'tank_liters']])
  expect(left(cell('credentials.csv', 'limit_per_fillup_brl', '-1'))).toEqual([['credentials.csv', 1, 'limit_per_fillup_brl']])
  expect(left(cell('sites.csv', 'lat', '999'))).toEqual([['sites.csv', 1, 'lat']])
})

test('invisible marks go away and endless names are cut', () => {
  const plate = read(files).dataset.vehicles[0].plate
  const { dataset } = read(change('vehicles.csv', (t) => t.replace(plate, `\u202e${plate}\u200b`)))
  expect(dataset.vehicles[0].plate).toBe(plate)
  const name = read(files).dataset.fleets[0].name
  expect(read(change('fleets.csv', (t) => t.replace(name, 'a '.repeat(50000)))).dataset.fleets[0].name).toHaveLength(121)
  expect(read(change('fleets.csv', (t) => t.replace(name, 'a'.repeat(50000)))).dataset.fleets[0].name).toHaveLength(41)
})

test('codes that are words of JavaScript are left out', () => {
  const id = read(files).dataset.vehicles[0].id
  for (const word of ['__proto__', 'constructor', 'toString']) {
    expect(left(change('vehicles.csv', (t) => t.replace(id, word)))).toEqual([['vehicles.csv', 1, 'vehicle_id']])
    expect(left(events(swap({ operation_id: word })))).toEqual([['events.jsonl', 1, 'operation_id']])
  }
})

test('what the app does not use is not kept, however deep it goes', () => {
  const deep = change('events.jsonl', (t) => t.replace('"network_ref"', `"hidden": ${'['.repeat(20000)}${']'.repeat(20000)}, "network_ref"`))
  expect(read(deep).dataset).toEqual(read(files).dataset)
  expect(() => structuredClone(read(deep).dataset)).not.toThrow()
})
