import Papa from 'papaparse'
import { FLEX } from '../rules/fuels'
import { KNOWN_RULES } from '../rules/policies'
import { cleanText, dateOrder, type DateOrder, isDate, isoDate, TOO_BIG, toNumber } from './cells'
import type { Dataset, FleetEvent, Site } from './types'
import { otherCurrency, type Unknown, Unknowns } from './unknown'

/** Columns the app uses. Anything else in the file is named as unknown and ignored. */
const COLUMNS = {
  'fleets.csv': ['fleet_id', 'fleet_name', 'legal_entity', 'cost_center'],
  'vehicles.csv': [
    'vehicle_id', 'fleet_id', 'plate', 'model', 'fuel_type', 'tank_liters',
    'expected_km_per_l', 'opening_odometer_km', 'status', 'retired_on',
  ],
  'credentials.csv': [
    'credential_id', 'fleet_id', 'status', 'blocked_at', 'limit_per_fillup_brl', 'allowed_categories',
  ],
  'assignments.csv': [
    'assignment_id', 'credential_id', 'vehicle_id', 'driver_id', 'driver_name', 'shift', 'valid_from', 'valid_to',
  ],
  'sites.csv': [
    'site_id', 'site_name', 'type', 'city', 'lat', 'lon', 'fuel_type',
    'list_price_brl', 'agreed_price_brl', 'agreed_from', 'agreed_to', 'opening_liters',
  ],
  'policies.csv': ['policy_id', 'fleet_id', 'rule', 'value', 'action', 'valid_from', 'valid_to'],
} as const

type CsvName = keyof typeof COLUMNS
const CSV_NAMES = Object.keys(COLUMNS) as CsvName[]
const EVENTS = 'events.jsonl'
/** No screen uses it, so its absence is only a notice. */
const OPTIONAL = 'fleet_weeks.csv'
export const FILE_NAMES = [...CSV_NAMES, OPTIONAL, EVENTS]

const EVENT_FIELDS = [
  'event_id', 'type', 'operation_id', 'fleet_id', 'vehicle_id', 'driver_id',
  'credential_id', 'site_id', 'occurred_at', 'available_at', 'data',
]
/** `if-any`: a number that isn't in every file, or a text that isn't. Without it, the data is still good. */
type FieldKind = 'number' | 'number-or-empty' | 'if-any' | 'text-if-any' | 'text' | 'any'
/** Fields of `data` the app uses, by event type: name and whether it must be a number. */
const DATA_FIELDS: Record<string, Record<string, FieldKind>> = {
  fillup_request: { liters: 'number', amount_brl: 'number', fuel_type: 'text', odometer_km: 'number-or-empty', category: 'text' },
  authorization: { amount_brl: 'number', result: 'text' },
  clearing: { amount_brl: 'number', network_ref: 'text' },
  adjustment: { amount_brl: 'number', network_ref: 'text' },
  // A blurry photo can leave the liters unread. The amount is enough to compare it with the charge.
  receipt: { fiscal_key: 'any', plate: 'any', liters: 'number-or-empty', amount_brl: 'number', items: 'any', confidence: 'text-if-any' },
  fiscal_doc: { fiscal_key: 'any', amount_brl: 'number' },
  telematics: { lat: 'number', lon: 'number' },
  tank_dispense: { liters: 'number' },
  tank_receipt: { liters: 'number' },
  tank_reading: { liters: 'number' },
  toll: { amount_brl: 'if-any', plaza: 'text-if-any' },
  maintenance: { parts_brl: 'if-any', labor_brl: 'if-any', kind: 'text-if-any' },
}

/** What each number can be. Outside of it, the row can't be used: a charge below zero isn't a charge. */
const RANGES: Record<string, [number, number]> = { lat: [-90, 90], lon: [-180, 180] }
const inRange = (n: number, column: string, type = '') => {
  // What a station gives back comes as an adjustment, below zero.
  const [min, max] = RANGES[column] ?? [type === 'adjustment' ? -TOO_BIG : 0, TOO_BIG]
  return n >= min && n <= max
}
/** Their amounts belong to a purchase: without its number, they would be lost. */
const OF_A_PURCHASE = ['fillup_request', 'authorization', 'clearing', 'adjustment', 'reversal', 'receipt', 'fiscal_doc']
const KNOWN_TYPES = new Set([...Object.keys(DATA_FIELDS), ...OF_A_PURCHASE])

export type ReadProblem =
  | { kind: 'missing-file'; file: string }
  | { kind: 'missing-column'; file: string; column: string }
  | { kind: 'repeated-column'; file: string; column: string }
  | { kind: 'no-rows'; file: string }
  | { kind: 'other-currency'; file: string; currency: string }

export interface SkippedRows {
  file: string
  count: number
  /** The first one, to find it: its line in the file and, if a value is to blame, which one */
  first?: BadRow
}

export interface BadRow {
  line: number
  column?: string
  value?: string
}

export type ReadResult =
  | { ok: false; problems: ReadProblem[] }
  | {
      ok: true
      dataset: Dataset
      skipped: SkippedRows[]
      missingOptional: string[]
      /** Rules, types of event, columns, words and currencies the app doesn't know */
      unknown: Unknown[]
      /** Rows that came more than once. Each one counts once. */
      repeated: { file: string; count: number }[]
      /** The same code with different data: only one can be used, and nobody can tell which one is right */
      clashes: { file: string; count: number }[]
      /** Files with the names of the columns and nothing below */
      emptyFiles: string[]
      /** Codes the purchases name that aren't in the file they should be in */
      unknownCodes: { file: string; count: number }[]
      /** How dates such as 15/03/2026 were read, if there were any */
      dateOrder: DateOrder | null
    }

export interface NamedText {
  /** Name or path: only the last part counts */
  name: string
  text: string
}

/** The name of the file without its folder. A second download is called "fleets (1).csv": it's the same file. */
export const baseName = (path: string) =>
  path.split(/[\\/]/).pop()!.toLowerCase().replace(/\s*\(\d+\)(?=\.\w+$)/, '')

/** Reads the files, checks them and builds the dataset. It never throws: problems come in the result. */
export function readFiles(files: NamedText[]): ReadResult {
  const byName = new Map<string, string>()
  for (const f of files) {
    const name = baseName(f.name)
    if (FILE_NAMES.includes(name) && !byName.has(name)) byName.set(name, f.text)
  }

  const problems: ReadProblem[] = []
  for (const file of [...CSV_NAMES, EVENTS]) if (!byName.has(file)) problems.push({ kind: 'missing-file', file })

  const tables = {} as Record<CsvName, Table>
  const skipped: SkippedRows[] = []
  for (const file of CSV_NAMES) {
    const text = byName.get(file)
    if (text === undefined) continue
    const table = readCsv(text)
    // An empty file: naming each of its columns wouldn't help.
    if (!table.header.length) problems.push({ kind: 'no-rows', file })
    else for (const column of COLUMNS[file]) {
      if (!table.header.includes(column)) problems.push({ kind: 'missing-column', file, column })
      else if (table.header.indexOf(column) !== table.header.lastIndexOf(column)) problems.push({ kind: 'repeated-column', file, column })
    }
    tables[file] = table
  }

  const text = byName.get(EVENTS)
  const lines = text === undefined ? null : readLines(text)
  if (lines) problems.push(...missingEventFields(lines.rows.map((l) => l.value)))
  // Without a fleet or an event there are no dates to work with.
  if (!problems.length && !tables['fleets.csv'].rows.length) problems.push({ kind: 'no-rows', file: 'fleets.csv' })
  if (!problems.length && !lines!.rows.length) problems.push({ kind: 'no-rows', file: EVENTS })
  if (problems.length) return { ok: false, problems }

  const unknown = new Unknowns()
  for (const file of CSV_NAMES) unknown.table(file, COLUMNS[file], tables[file].rows)

  const order = dateOrder(CSV_NAMES.flatMap((file) => dateCells(tables[file])))
  let slashDates = false
  const repeated: { file: string; count: number }[] = []
  const clashes: { file: string; count: number }[] = []
  /**
   * Turns rows into records. A row that can't be read is left out and counted.
   * With `key`, two rows with the same code are the same thing and the last one wins. Without it, only identical rows are.
   */
  const build = <T>(file: CsvName, make: (r: Reader) => T, key?: (record: T) => string): T[] => {
    const { rows, bad, decimalComma } = tables[file]
    const out = new Map<string, T>()
    const failed = [...bad]
    let twice = 0
    const clashing = new Set<string>()
    for (const { line, cells } of rows) {
      const reader = new Reader(cells, decimalComma, order)
      const record = make(reader)
      slashDates ||= reader.slashDates
      if (reader.failed) {
        failed.push({ line, ...reader.failed })
        continue
      }
      const id = key ? key(record) : JSON.stringify(cells)
      const before = out.get(id)
      if (before && JSON.stringify(before) !== JSON.stringify(record)) clashing.add(id)
      else if (before) twice++
      out.set(id, record)
    }
    if (failed.length) skipped.push({ file, count: failed.length, first: failed.sort((a, b) => a.line - b.line)[0] })
    if (twice) repeated.push({ file, count: twice })
    if (clashing.size) clashes.push({ file, count: clashing.size })
    return [...out.values()]
  }

  const fleets = build('fleets.csv', (r) => ({
    id: r.id('fleet_id'),
    name: r.text('fleet_name') || r.text('fleet_id'),
    legalEntity: r.text('legal_entity'),
    costCenter: r.text('cost_center'),
  }), (f) => f.id)
  const vehicles = build('vehicles.csv', (r) => ({
    id: r.id('vehicle_id'),
    fleetId: r.id('fleet_id'),
    // Without a plate, its code is what tells it apart on the screens.
    plate: r.text('plate') || r.text('vehicle_id'),
    model: r.text('model'),
    fuel: r.code('fuel_type').replace(/^flex.*/, FLEX),
    tankLiters: r.number('tank_liters'),
    expectedKmPerL: r.number('expected_km_per_l'),
    openingOdometer: r.number('opening_odometer_km'),
    status: r.code('status'),
    retiredOn: r.date('retired_on'),
  }), (v) => v.id)
  const cards = build('credentials.csv', (r) => ({
    id: r.id('credential_id'),
    fleetId: r.id('fleet_id'),
    form: r.code('form'),
    last4: r.text('last4') || undefined,
    status: r.code('status'),
    blockedAt: r.date('blocked_at'),
    limit: r.number('limit_per_fillup_brl'),
    allowedCategories: r.code('allowed_categories').split('|').map((c) => c.trim()).filter(Boolean),
  }), (c) => c.id)
  const assignments = build('assignments.csv', (r) => ({
    id: r.id('assignment_id'),
    cardId: r.id('credential_id'),
    vehicleId: r.id('vehicle_id'),
    driverId: r.id('driver_id'),
    driverName: r.text('driver_name') || r.text('driver_id'),
    shift: r.code('shift') || 'any',
    validFrom: r.date('valid_from') ?? '',
    validTo: r.date('valid_to'),
  }))
  const policies = build('policies.csv', (r) => {
    const rule = r.id('rule').toLowerCase()
    return {
      id: r.text('policy_id'),
      fleetId: r.id('fleet_id'),
      rule,
      // Every rule the app checks is a number, except the stations.
      value: KNOWN_RULES.includes(rule) && rule !== 'blocked_site' ? r.numberText('value') : r.id('value'),
      action: r.code('action'),
      validFrom: r.date('valid_from') ?? '',
      validTo: r.date('valid_to'),
    }
  })

  // One row per station and fuel.
  const sites = new Map<string, Site>()
  const rowsOfSites = build('sites.csv', (r) => ({
    head: {
      id: r.id('site_id'),
      name: r.text('site_name') || r.text('site_id'),
      type: r.code('type'),
      city: r.text('city'),
      lat: r.number('lat'),
      lon: r.number('lon'),
      openingLiters: r.number('opening_liters'),
      capacityLiters: r.number('tank_capacity_l'),
    },
    price: {
      fuel: r.code('fuel_type'),
      list: r.number('list_price_brl'),
      agreed: r.number('agreed_price_brl'),
      agreedFrom: r.date('agreed_from'),
      agreedTo: r.date('agreed_to'),
    },
  }))
  for (const { head, price } of rowsOfSites) {
    const site = sites.get(head.id) ?? { ...head, prices: [] }
    site.prices.push(price)
    sites.set(head.id, site)
  }

  const events: FleetEvent[] = []
  const seen = new Map<string, FleetEvent>()
  const badEvents = [...lines!.bad]
  const clashingEvents = new Set<string>()
  const others = new Set<string>()
  for (const { line, value } of lines!.rows) {
    // Reais and dollars can't be added up: an amount in another currency stays out, and it says so.
    const type = cleanText(String(value.type ?? '')).toLowerCase()
    const currency = Object.keys(DATA_FIELDS[type] ?? {}).some((f) => f.endsWith('_brl')) ? otherCurrency(value) : null
    if (currency) {
      unknown.add('currency', currency, EVENTS, value)
      others.add(currency)
      continue
    }
    const event = toEvent(value)
    if ('column' in event) badEvents.push({ line, ...event })
    else if (!seen.has(event.id)) {
      // The same event can be delivered twice. It counts once.
      seen.set(event.id, event)
      events.push(event)
      // A misspelled charge would be missing from the spending.
      if (!KNOWN_TYPES.has(event.type)) unknown.add('event', event.type, EVENTS, value)
      else unknown.fields(EVENTS, event.type, value, [...EVENT_FIELDS, 'source'], Object.keys(DATA_FIELDS[event.type] ?? {}), ITEM_FIELDS)
    } else if (JSON.stringify(seen.get(event.id)) !== JSON.stringify(event)) clashingEvents.add(event.operationId || event.id)
  }
  for (const id of clashingPurchases(events)) clashingEvents.add(id)
  if (clashingEvents.size) clashes.push({ file: EVENTS, count: clashingEvents.size })
  if (badEvents.length) skipped.push({ file: EVENTS, count: badEvents.length, first: badEvents.sort((a, b) => a.line - b.line)[0] })
  if (others.size && !events.some((e) => e.type === 'clearing')) {
    return { ok: false, problems: [{ kind: 'other-currency', file: EVENTS, currency: [...others].join(', ') }] }
  }
  if (!events.length) return { ok: false, problems: [{ kind: 'no-rows', file: EVENTS }] }

  const named = (field: 'vehicleId' | 'cardId' | 'siteId', file: CsvName, known: Iterable<string>) => {
    const ids = new Set(known)
    const missing = new Set(events.filter((e) => e.operationId && e[field] && !ids.has(e[field])).map((e) => e[field]))
    return missing.size ? [{ file, count: missing.size }] : []
  }

  return {
    ok: true,
    dataset: { fleets, vehicles, cards, assignments, sites: [...sites.values()], policies, events },
    skipped,
    repeated,
    clashes,
    unknown: unknown.list(),
    emptyFiles: CSV_NAMES.filter((file) => !tables[file].rows.length && !tables[file].bad.length),
    unknownCodes: [
      ...named('vehicleId', 'vehicles.csv', vehicles.map((v) => v.id)),
      ...named('cardId', 'credentials.csv', cards.map((c) => c.id)),
      ...named('siteId', 'sites.csv', sites.keys()),
    ],
    dateOrder: slashDates ? order : null,
    missingOptional: byName.has(OPTIONAL) ? [] : [OPTIONAL],
  }
}

type Row = Record<string, string>

interface Table {
  header: string[]
  rows: { line: number; cells: Row }[]
  bad: BadRow[]
  /** A spreadsheet in Spanish or Portuguese separates the columns with ; and the decimals with a comma */
  decimalComma: boolean
}

function readCsv(text: string): Table {
  const clean = text.replace(/^\uFEFF/, '')
  let parsed = Papa.parse<string[]>(clean)
  // A quote that never closes swallows every row below it. Line by line, only its own is lost.
  if (parsed.errors.some((e) => e.code === 'MissingQuotes')) {
    const { delimiter } = parsed.meta
    const data = clean.split(/\r\n|\n|\r/).map((line) => {
      const one = Papa.parse<string[]>(line, { delimiter })
      return one.errors.some((e) => e.code === 'MissingQuotes') ? [line] : (one.data[0] ?? [])
    })
    parsed = { ...parsed, data }
  }
  const all = parsed.data.map((cells, i) => ({ line: i + 1, cells: cells.map(cleanText) })).filter((r) => r.cells.some(Boolean))
  const [first, ...body] = all
  const header = (first?.cells ?? []).map((h) => h.toLowerCase())
  const rows: Table['rows'] = []
  const bad: BadRow[] = []
  for (const { line, cells } of body) {
    // More or fewer cells than the header: the values would land in the wrong column. Empty ones at the end do no harm.
    if (cells.length < header.length || cells.slice(header.length).some(Boolean)) bad.push({ line })
    else rows.push({ line, cells: Object.fromEntries(header.map((h, i) => [h, cells[i]])) })
  }
  return { header, rows, bad, decimalComma: parsed.meta.delimiter !== ',' }
}

const DATE_COLUMNS = ['retired_on', 'blocked_at', 'valid_from', 'valid_to', 'agreed_from', 'agreed_to']
const dateCells = ({ rows }: Table) => rows.flatMap((r) => DATE_COLUMNS.map((c) => r.cells[c] ?? ''))

/** Longer than any name or word. The rest would only push everything else off the screen. */
const LONGEST = 120
const LONG_WORD = /(\S{40})\S+/g
/** Names JavaScript keeps for itself. As a code, they would be found in every list. */
const isReserved = (code: string) => code in Object.prototype

/** Reads one row and remembers the first value that was unusable. */
class Reader {
  failed: { column: string; value: string } | null = null
  slashDates = false
  constructor(private row: Row, private decimalComma: boolean, private order: DateOrder) {}
  private raw(column: string) {
    return this.row[column] ?? ''
  }
  text(column: string) {
    const value = this.raw(column).replace(LONG_WORD, '$1…')
    return value.length > LONGEST ? `${value.slice(0, LONGEST)}…` : value
  }
  /** A word the app compares with others, such as a state: Active and active are the same. */
  code(column: string) {
    return this.text(column).toLowerCase()
  }
  private fail(column: string) {
    this.failed ??= { column, value: short(this.raw(column)) }
  }
  id(column: string) {
    const value = this.raw(column)
    if (!value || isReserved(value)) this.fail(column)
    return value
  }
  number(column: string) {
    const value = this.text(column)
    if (!value) return null
    const n = toNumber(value, this.decimalComma)
    if (n == null || !inRange(n, column)) this.fail(column)
    return n
  }
  numberText(column: string) {
    const n = this.number(column)
    if (n == null) this.fail(column)
    return String(n)
  }
  date(column: string) {
    const value = this.text(column)
    if (!value || isDate(value)) return value || null
    const iso = isoDate(value, this.order)
    if (iso) this.slashDates = true
    else this.fail(column)
    return iso
  }
}

/** A value that can't be used, as it came, to show it in a notice */
const short = (value: unknown) => {
  const text = value == null || typeof value === 'object' ? '' : String(value)
  return text.length > 60 ? `${text.slice(0, 60)}…` : text
}

interface Line {
  line: number
  value: Record<string, unknown>
}

function readLines(text: string) {
  const rows: Line[] = []
  const bad: BadRow[] = []
  const add = (line: number, value: unknown) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) rows.push({ line, value: value as Line['value'] })
    else bad.push({ line })
  }
  const clean = text.replace(/^\uFEFF/, '')
  // One list with every event, instead of one event per line.
  if (clean.trimStart().startsWith('[')) {
    try {
      const list = JSON.parse(clean)
      if (Array.isArray(list)) {
        list.forEach((value, i) => add(i + 1, value))
        return { rows, bad }
      }
    } catch {
      // Not a whole list: it's read line by line, and what can't be read is counted.
    }
  }
  clean.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return
    try {
      add(i + 1, JSON.parse(line))
    } catch {
      bad.push({ line: i + 1 })
    }
  })
  return { rows, bad }
}

/** A field counts as missing when no line brings it, not when one line does without it. */
function missingEventFields(rows: Record<string, unknown>[]): ReadProblem[] {
  if (!rows.length) return []
  const problems: ReadProblem[] = []
  for (const field of EVENT_FIELDS) {
    if (!rows.some((r) => field in r)) problems.push({ kind: 'missing-column', file: EVENTS, column: field })
  }
  if (problems.length) return problems
  for (const [type, fields] of Object.entries(DATA_FIELDS)) {
    const ofType = rows.filter((r) => String(r.type ?? '').toLowerCase() === type)
    if (!ofType.length) continue
    for (const [field, kind] of Object.entries(fields)) {
      if (kind.endsWith('if-any')) continue
      if (!ofType.some((r) => field in ((r.data as object) ?? {}))) {
        problems.push({ kind: 'missing-column', file: EVENTS, column: `${type} · data.${field}` })
      }
    }
  }
  return problems
}

const ITEM_FIELDS = ['name', 'category', 'liters', 'amount_brl']
/** Those fields, if they are a text or a number. The list of items of a receipt is looked at apart. */
const plain = (from: Record<string, unknown>, fields: string[]) =>
  Object.fromEntries(fields.filter((f) => f in from).map((f) => [f, typeof from[f] === 'object' && !(f === 'items' && Array.isArray(from[f])) ? null : from[f]]))

/** The event, or the field that makes it unusable. */
function toEvent(raw: Record<string, unknown>): FleetEvent | { column: string; value: string } {
  const text = (field: string) => (raw[field] == null || typeof raw[field] === 'object' ? '' : cleanText(String(raw[field])))
  const type = text('type').toLowerCase()
  const bad = (column: string, value: unknown) => ({ column, value: short(value) })
  for (const field of ['event_id', 'type']) if (!text(field)) return bad(field, '')
  for (const field of EVENT_FIELDS.filter((f) => f.endsWith('_id'))) if (isReserved(text(field))) return bad(field, raw[field])
  for (const field of ['occurred_at', 'available_at']) {
    // Another century is a mistake, and it would stretch every chart up to there.
    if (!isDate(text(field)) || !text(field).startsWith('20')) return bad(field, raw[field])
  }
  if (OF_A_PURCHASE.includes(type) && !text('operation_id')) return bad('operation_id', '')
  if (!raw.data || typeof raw.data !== 'object' || Array.isArray(raw.data)) return bad('data', '')
  // Only what the app uses is kept: a file can hide anything in the rest, even something the browser can't save.
  const fields = Object.keys(DATA_FIELDS[type] ?? {})
  const data = plain(raw.data as Record<string, unknown>, fields)
  if (Array.isArray(data.items)) data.items = data.items.flatMap((i) => (i && typeof i === 'object' ? [plain(i, ITEM_FIELDS)] : []))
  for (const [field, kind] of Object.entries(DATA_FIELDS[type] ?? {})) {
    if (kind.startsWith('text') || kind === 'any') continue
    const value = data[field]
    // Some programs write the numbers between quotes.
    const n = typeof value === 'number' ? value : typeof value === 'string' ? toNumber(value, false) : null
    if (n == null ? kind === 'number' || (value != null && value !== '') : !inRange(n, field, type)) return bad(`data.${field}`, value)
    data[field] = n
  }
  for (const field of ['fuel_type', 'category', 'result']) if (typeof data[field] === 'string') data[field] = data[field].toLowerCase()
  return {
    id: text('event_id'),
    source: text('source').toLowerCase(),
    type,
    operationId: text('operation_id'),
    fleetId: text('fleet_id'),
    vehicleId: text('vehicle_id'),
    driverId: text('driver_id'),
    cardId: text('credential_id'),
    siteId: text('site_id'),
    occurredAt: text('occurred_at'),
    availableAt: text('available_at'),
    data,
  }
}

/** Purchases with two different requests, receipts or invoices, or with the same charge for two amounts. The first one counts. */
function clashingPurchases(events: FleetEvent[]): string[] {
  const first = new Map<string, string>()
  const out = new Set<string>()
  for (const { type, operationId, data } of events) {
    if (!operationId || type === 'reversal' || !OF_A_PURCHASE.includes(type)) continue
    // Two charges with different references are two charges.
    const ref = type === 'clearing' || type === 'adjustment' ? data.network_ref : ''
    if (ref == null) continue
    const key = JSON.stringify([operationId, type, ref])
    const content = JSON.stringify(data)
    if (!first.has(key)) first.set(key, content)
    else if (first.get(key) !== content) out.add(operationId)
  }
  return [...out]
}
