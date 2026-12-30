import Papa from 'papaparse'
import { expect, test } from 'vitest'
import { dateOrder, isoDate, toNumber } from '../src/data/cells'
import { buildModel } from '../src/data/model'
import { type NamedText, readFiles } from '../src/data/read-files'
import { readChosen } from '../src/data/sample'
import { filesIn, read, SAMPLE_DIR } from './helpers'

/** The same data saved again by a spreadsheet, or by another program, has to give the same results. */
const files = filesIn(SAMPLE_DIR)
const isCsv = (f: NamedText) => f.name.endsWith('.csv')
const each = (which: (f: NamedText) => boolean, change: (text: string) => string) =>
  files.map((f) => (which(f) ? { ...f, text: change(f.text) } : f))
const cells = (change: (cell: string) => string, delimiter = ',') => (text: string) =>
  Papa.unparse(Papa.parse<string[]>(text, { skipEmptyLines: true }).data.map((r) => r.map(change)), { delimiter })
const events = (change: (e: Record<string, any>) => unknown) =>
  each((f) => !isCsv(f), (t) => t.trim().split('\n').map((l) => JSON.stringify(change(JSON.parse(l)))).join('\n'))
const original = read(files).dataset
const same = (changed: NamedText[]) => {
  const result = read(changed)
  expect(result.skipped).toEqual([])
  expect(result.dataset).toEqual(original)
  return result
}

test('reads numbers as they are written in each country, and nothing that can be two numbers', () => {
  expect(['6.15', '6,15', '1.234,56', '1,234.56', '-22,9328', '480', '1e3'].map((t) => toNumber(t, false))).toEqual([6.15, 6.15, 1234.56, 1234.56, -22.9328, 480, 1000])
  expect(toNumber('5,125', false)).toBeNull()
  expect(toNumber('5,125', true)).toBe(5.125)
  expect(['mucho', '', '12 l', '1,2,3', '0x10', 'Infinity'].map((t) => toNumber(t, true))).toEqual([null, null, null, null, null, null])
})

test('knows whether the day or the month goes first, and rejects days that do not exist', () => {
  expect(dateOrder(['03/04/2026', '15/03/2026'])).toBe('day-first')
  expect(dateOrder(['03/04/2026', '03/15/2026'])).toBe('month-first')
  expect(dateOrder(['03/04/2026', '2026-03-15'])).toBe('day-first')
  expect(isoDate('5/3/26', 'day-first')).toBe('2026-03-05')
  expect(isoDate('31/02/2026', 'day-first')).toBeNull()
})

test('a spreadsheet in Portuguese: semicolons, decimal commas and dates such as 15/03/2026', () => {
  const saved = each(isCsv, cells((c) => (/^-?\d+\.\d+$/.test(c) ? c.replace('.', ',') : c.replace(/^(\d{4})-(\d\d)-(\d\d)$/, '$3/$2/$1')), ';'))
  expect(same(saved).dateOrder).toBe('day-first')
})

test('a spreadsheet in English: dates such as 3/15/2026', () => {
  const saved = each(isCsv, cells((c) => c.replace(/^(\d{4})-0?(\d+)-0?(\d+)$/, '$2/$3/$1')))
  expect(same(saved).dateOrder).toBe('month-first')
})

test('capitals, numbers between quotes, a list of events and commas at the end change nothing', () => {
  same(each(isCsv, (t) => t.replace(/^.*/, (h) => h.toUpperCase()).replaceAll(',active,', ',Active,').replaceAll(',fuel', ',FUEL')))
  same(each(isCsv, (t) => t.trim().split('\n').map((l, i) => (i ? `${l},` : l)).join('\n')))
  same(each((f) => !isCsv(f), (t) => `[${t.trim().split('\n').join(',\n')}]`))
  const quoted = events((e) => ({ ...e, data: { ...e.data, ...(e.type in { clearing: 1, receipt: 1, authorization: 1 } && { amount_brl: String(e.data.amount_brl) }) } }))
  same(quoted)
})

test('a row that comes twice counts once, and it says so', () => {
  const result = read(each((f) => isCsv(f) && f.name !== 'fleet_weeks.csv', (t) => `${t.trim()}\n${t.trim().split('\n').slice(1).join('\n')}`))
  expect(result.dataset).toEqual(original)
  expect(result.repeated).toContainEqual({ file: 'vehicles.csv', count: 91 })
})

test('says which line and value could not be read, also in the rules', () => {
  const broken = files.map((f) => (f.name === 'policies.csv' ? { ...f, text: f.text.replace('max_fillups_per_day,2', 'max_fillups_per_day,dos') } : f))
  expect(read(broken).skipped).toEqual([{ file: 'policies.csv', count: 1, first: { line: 3, column: 'value', value: 'dos' } }])
})

test('an empty file is one problem, not one per column', () => {
  expect(readFiles(files.map((f) => (f.name === 'sites.csv' ? { ...f, text: '' } : f)))).toEqual({ ok: false, problems: [{ kind: 'no-rows', file: 'sites.csv' }] })
  expect(read(files.map((f) => (f.name === 'policies.csv' ? { ...f, text: f.text.split('\n')[0] } : f))).emptyFiles).toEqual(['policies.csv'])
})

test('says how many codes of the purchases are missing from the other files', () => {
  const without = files.map((f) => (f.name === 'vehicles.csv' ? { ...f, text: f.text.split('\n').filter((l) => !l.startsWith('V101,')).join('\n') } : f))
  expect(read(without).unknownCodes).toEqual([{ file: 'vehicles.csv', count: 1 }])
  expect(read(files).unknownCodes).toEqual([])
})

test('a receipt whose liters could not be read still counts as a receipt', () => {
  const model = buildModel(read(events((e) => (e.type === 'receipt' ? { ...e, data: { ...e.data, liters: null } } : e))).dataset)
  expect(model.purchases.filter((p) => p.op.receipt)).toHaveLength(318)
  expect(model.purchases.filter((p) => p.state === 'ready')).toHaveLength(288)
})

test('without plates in vehicles.csv, no receipt is said to have the plate of another vehicle', () => {
  const none = original.vehicles.map((v) => ({ ...v, plate: v.id }))
  const model = buildModel({ ...original, vehicles: none })
  expect(model.purchases.filter((p) => p.labels.vehicleReasons.includes('plate'))).toEqual([])
})

test('finds the files with the names and encodings a computer gives them', async () => {
  const utf16 = (text: string) => new Uint8Array([0xff, 0xfe, ...new Uint8Array(Uint16Array.from(text, (c) => c.charCodeAt(0)).buffer)])
  const chosen = await readChosen(
    files.map((f) => Object.assign(new File([isCsv(f) ? utf16(f.text) : f.text], f.name.replace('.', ' (1).')), { webkitRelativePath: '' })),
  )
  same(chosen)
})
