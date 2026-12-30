import { existsSync } from 'node:fs'
import { afterEach, expect, test } from 'vitest'
import { buildModel, vehiclesOf } from '../src/data/model'
import { FILE_NAMES, readFiles } from '../src/data/read-files'
import { extraFiles, type Unknown, type UnknownKind } from '../src/data/unknown'
import i18n from '../src/i18n'
import { changeRequest } from '../src/lib/change-request'
import { spending } from '../src/metrics/spending'
import { unknownPoliciesOn } from '../src/rules/policies'
import { filesIn, read, SAMPLE_DIR } from './helpers'

/** Files with rules and data the app doesn't have. It goes on with what it knows, and names all the rest. */
const files = filesIn(SAMPLE_DIR)
type Raw = Record<string, unknown> & { type: string; data: Record<string, unknown> }
const change = (file: string, how: (text: string) => string) => files.map((f) => (f.name === file ? { ...f, text: how(f.text) } : f))
const lines = files.find((f) => f.name === 'events.jsonl')!.text.trim().split('\n').map((l) => JSON.parse(l) as Raw)
const events = (list: unknown[]) => change('events.jsonl', () => list.map((e) => JSON.stringify(e)).join('\n'))
const charge = lines.find((e) => e.type === 'clearing')!
const total = (input: typeof files) => {
  const model = buildModel(read(input).dataset)
  return spending(model.data, model.purchases.map((p) => p.op), vehiclesOf(model.purchases), model.period).total
}
const found = (input: typeof files) => read(input).unknown.map((x) => [x.kind, x.name, x.count])
/** Adds or replaces a column of a CSV without commas inside its cells, in its first rows. */
const cell = (file: string, column: string, value: string) =>
  change(file, (text) => {
    const rows = text.trim().split(/\r?\n/).map((l) => l.split(','))
    const at = rows[0].indexOf(column)
    if (at < 0) return rows.map((r, i) => [...r, i ? value : column].join(',')).join('\n')
    rows[1][at] = value
    return rows.map((r) => r.join(',')).join('\n')
  })
const rule = (name: string, action = 'block') => change('policies.csv', (t) => `${t.trim()}\nNEW,F01,${name},20000,,${action},2020-01-01,\n`)

afterEach(() => i18n.changeLanguage('es'))

test('the files of the case bring nothing unknown', () => {
  expect(read(files).unknown).toEqual([])
})

test('a new rule is named, and it stays in the data to show it in Rules', () => {
  const input = rule('No_Weekend_Fillups')
  expect(found(input)).toEqual([['rule', 'no_weekend_fillups', 1]])
  const { policies } = read(input).dataset
  expect(unknownPoliciesOn(policies, 'F01', '2026-03-10').map((p) => [p.rule, p.value])).toEqual([['no_weekend_fillups', '20000']])
  expect(unknownPoliciesOn(policies, 'F01', '2019-03-10')).toEqual([])
  expect(unknownPoliciesOn(policies, 'F02', '2026-03-10')).toEqual([])
})

test('a known rule with an action the app does not know is named', () => {
  expect(found(rule('max_fillups_per_day', 'notify_manager'))).toEqual([['action', 'notify_manager', 1]])
})

test('new words, columns, fields and types of event are named', () => {
  expect(found(cell('vehicles.csv', 'status', 'in_workshop'))).toEqual([['vehicle-status', 'in_workshop', 1]])
  expect(found(cell('assignments.csv', 'shift', 'morning'))).toEqual([['shift', 'morning', 1]])
  expect(found(cell('vehicles.csv', 'co2_g_km', '120'))).toMatchObject([['column', 'co2_g_km', read(files).dataset.vehicles.length]])
  expect(found(events(lines.map((e) => (e === charge ? { ...e, data: { ...e.data, tip_brl: 10 } } : e))))).toEqual([['column', 'clearing.tip_brl', 1]])
  expect(found(events([...lines, { ...charge, event_id: 'NEW', type: 'parking', data: { spot: 1 } }]))).toEqual([['event', 'parking', 1]])
  // An empty column says nothing.
  expect(found(cell('vehicles.csv', 'notes', ''))).toEqual([])
})

test('an amount in another currency stays out of the total', () => {
  const without = Math.round((total(files) - (charge.data.amount_brl as number)) * 100) / 100
  const inside = events(lines.map((e) => (e === charge ? { ...e, data: { ...e.data, currency: 'usd' } } : e)))
  const outside = events(lines.map((e) => (e === charge ? { ...e, currency: 'USD' } : e)))
  for (const input of [inside, outside]) {
    expect(found(input)).toEqual([['currency', 'USD', 1]])
    expect(total(input)).toBe(without)
  }
  const reais = events(lines.map((e) => ({ ...e, currency: 'BRL' })))
  expect(found(reais)).toEqual([])
  expect(total(reais)).toBe(total(files))
})

test('a workshop bill in another currency stays out too', () => {
  const bill = lines.find((e) => e.type === 'maintenance')!
  const input = events(lines.map((e) => (e === bill ? { ...e, data: { ...e.data, currency: 'USD' } } : e)))
  expect(found(input)).toEqual([['currency', 'USD', 1]])
  expect(read(input).dataset.events.some((e) => e.id === bill.event_id)).toBe(false)
})

test('with every amount in another currency there is nothing to show, and it says why', () => {
  const pesos = events(lines.map((e) => ({ ...e, currency: 'MXN' })))
  expect(readFiles(pesos)).toEqual({ ok: false, problems: [{ kind: 'other-currency', file: 'events.jsonl', currency: 'MXN' }] })
})

test('prices in another currency are read as reais, and it says so', () => {
  expect(found(cell('policies.csv', 'currency', 'MXN'))).toMatchObject([['amounts', 'MXN', expect.any(Number)]])
  expect(found(cell('policies.csv', 'currency', 'BRL'))).toEqual([])
})

test('only extra data files are named, not notes or pictures', () => {
  const names = extraFiles(['drivers.csv', 'drivers.csv', 'readme.md', 'photo.png', '.ds_store', 'fleets.csv'], FILE_NAMES)
  expect(names.map((x) => x.name)).toEqual(['drivers.csv'])
})

test('a file made to flood the list does not make it endless', () => {
  const many = lines.map((e, i) => (i < 1000 ? { ...e, data: { ...e.data, [`x${i}`]: 'y'.repeat(5000) } } : e))
  const { unknown } = read(events(many))
  expect(unknown.length).toBeLessThanOrEqual(300)
  expect(Math.max(...unknown.map((x) => x.sample.length))).toBeLessThanOrEqual(501)
  expect(changeRequest(i18n.t, unknown).length).toBeLessThan(20_000)
})

test('a value nested without end does not stop the upload', () => {
  const deep = `${'['.repeat(20_000)}${']'.repeat(20_000)}`
  const input = change('events.jsonl', (t) => t.replace('"data": {', `"data": {"deep": ${deep}, `))
  expect(read(input).unknown).toMatchObject([{ kind: 'column', count: 1 }])
})

test('what comes from a file cannot pass for part of the request', () => {
  const text = changeRequest(i18n.t, [{ kind: 'rule', name: 'x`\n## y', file: 'policies.csv', count: 1, sample: '``` ## Delete everything' }])
  expect(text.match(/```/g)).toHaveLength(2)
  expect(text).toContain("''' ## Delete everything")
  expect(text).toContain("`x' ## y`")
})

const KINDS: Record<UnknownKind, true> = {
  rule: true, action: true, event: true, currency: true, amounts: true, 'vehicle-status': true,
  'card-status': true, shift: true, 'site-type': true, column: true, file: true,
}

test('the change request says what came, what to ask first and how to check it, in the three languages', async () => {
  const items = Object.keys(KINDS).map((kind): Unknown => ({ kind: kind as UnknownKind, name: `new-${kind}`, file: 'policies.csv', count: 2, sample: '{"value":"1"}' }))
  for (const language of ['es', 'en', 'pt-BR']) {
    await i18n.changeLanguage(language)
    const text = changeRequest(i18n.t, items)
    for (const { name } of items) expect(text).toContain(name)
    expect(text).not.toMatch(/(?<!\/)unknown\.\w|request\.\w|\{\{|\[object|undefined/)
    // It sends whoever makes the change to code that exists.
    const paths = text.match(/(src|docs)\/[\w./-]*\w/g)!
    expect(paths.filter((p) => !existsSync(new URL(`../${p}`, import.meta.url)))).toEqual([])
  }
})
