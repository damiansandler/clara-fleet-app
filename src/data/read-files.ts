import Papa from 'papaparse'
import { KNOWN_RULES } from '../rules/policies'
import type { Dataset, FleetEvent, Site } from './types'

/** Columns the app uses. Anything else in the file is ignored. */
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
/** Fields of `data` the app uses, by event type: name and whether it must be a number. */
const DATA_FIELDS: Record<string, Record<string, 'number' | 'text' | 'any'>> = {
  fillup_request: { liters: 'number', amount_brl: 'number', fuel_type: 'text', odometer_km: 'any', category: 'text' },
  authorization: { amount_brl: 'number', result: 'text' },
  clearing: { amount_brl: 'number', network_ref: 'text' },
  adjustment: { amount_brl: 'number', network_ref: 'text' },
  receipt: { fiscal_key: 'any', plate: 'any', liters: 'number', amount_brl: 'number', items: 'any' },
  fiscal_doc: { fiscal_key: 'any', amount_brl: 'number' },
  telematics: { lat: 'number', lon: 'number' },
  tank_dispense: { liters: 'number' },
  tank_receipt: { liters: 'number' },
  tank_reading: { liters: 'number' },
}

export type ReadProblem =
  | { kind: 'missing-file'; file: string }
  | { kind: 'missing-column'; file: string; column: string }
  | { kind: 'no-rows'; file: string }

export interface SkippedRows {
  file: string
  count: number
}

export type ReadResult =
  | { ok: false; problems: ReadProblem[] }
  | {
      ok: true
      dataset: Dataset
      skipped: SkippedRows[]
      missingOptional: string[]
      /** Rules in policies.csv the app doesn't know how to check */
      unknownRules: string[]
    }

export interface NamedText {
  /** Name or path: only the last part counts */
  name: string
  text: string
}

export const baseName = (path: string) => path.split(/[\\/]/).pop()!.toLowerCase()

/** Reads the files, checks them and builds the dataset. It never throws: problems come in the result. */
export function readFiles(files: NamedText[]): ReadResult {
  const byName = new Map<string, string>()
  for (const f of files) {
    const name = baseName(f.name)
    if (FILE_NAMES.includes(name) && !byName.has(name)) byName.set(name, f.text)
  }

  const problems: ReadProblem[] = []
  for (const file of [...CSV_NAMES, EVENTS]) if (!byName.has(file)) problems.push({ kind: 'missing-file', file })

  const tables = {} as Record<CsvName, Row[]>
  const skipped: SkippedRows[] = []
  for (const file of CSV_NAMES) {
    const text = byName.get(file)
    if (text === undefined) continue
    const { header, rows, bad } = readCsv(text)
    for (const column of COLUMNS[file]) {
      if (!header.includes(column)) problems.push({ kind: 'missing-column', file, column })
    }
    tables[file] = rows
    skipped.push({ file, count: bad })
  }

  const text = byName.get(EVENTS)
  const lines = text === undefined ? null : readLines(text)
  if (lines) problems.push(...missingEventFields(lines.rows))
  // Without a fleet or an event there are no dates to work with.
  if (!problems.length && !tables['fleets.csv'].length) problems.push({ kind: 'no-rows', file: 'fleets.csv' })
  if (!problems.length && !lines!.rows.length) problems.push({ kind: 'no-rows', file: EVENTS })
  if (problems.length) return { ok: false, problems }

  const count = (file: string, n: number) => {
    const entry = skipped.find((s) => s.file === file)
    if (entry) entry.count += n
    else skipped.push({ file, count: n })
  }
  /** Turns rows into records. A row that can't be read is left out and counted. */
  const build = <T>(file: CsvName, make: (r: Reader) => T): T[] => {
    const out: T[] = []
    let bad = 0
    for (const row of tables[file]) {
      const reader = new Reader(row)
      const record = make(reader)
      if (reader.failed) bad++
      else out.push(record)
    }
    count(file, bad)
    return out
  }

  const fleets = build('fleets.csv', (r) => ({
    id: r.id('fleet_id'),
    name: r.text('fleet_name') || r.text('fleet_id'),
    legalEntity: r.text('legal_entity'),
    costCenter: r.text('cost_center'),
  }))
  const vehicles = build('vehicles.csv', (r) => ({
    id: r.id('vehicle_id'),
    fleetId: r.id('fleet_id'),
    plate: r.text('plate'),
    model: r.text('model'),
    fuel: r.text('fuel_type'),
    tankLiters: r.number('tank_liters'),
    expectedKmPerL: r.number('expected_km_per_l'),
    openingOdometer: r.number('opening_odometer_km'),
    status: r.text('status').toLowerCase(),
    retiredOn: r.date('retired_on'),
  }))
  const cards = build('credentials.csv', (r) => ({
    id: r.id('credential_id'),
    fleetId: r.id('fleet_id'),
    form: r.text('form').toLowerCase(),
    last4: r.text('last4') || undefined,
    status: r.text('status').toLowerCase(),
    blockedAt: r.date('blocked_at'),
    limit: r.number('limit_per_fillup_brl'),
    allowedCategories: r.text('allowed_categories').split('|').map((c) => c.trim()).filter(Boolean),
  }))
  const assignments = build('assignments.csv', (r) => ({
    id: r.id('assignment_id'),
    cardId: r.id('credential_id'),
    vehicleId: r.id('vehicle_id'),
    driverId: r.id('driver_id'),
    driverName: r.text('driver_name') || r.text('driver_id'),
    shift: r.text('shift').toLowerCase() || 'any',
    validFrom: r.date('valid_from') ?? '',
    validTo: r.date('valid_to'),
  }))
  const policies = build('policies.csv', (r) => ({
    id: r.text('policy_id'),
    fleetId: r.id('fleet_id'),
    rule: r.id('rule'),
    value: r.id('value'),
    action: r.text('action').toLowerCase(),
    validFrom: r.date('valid_from') ?? '',
    validTo: r.date('valid_to'),
  }))

  const sites = new Map<string, Site>()
  build('sites.csv', (r) => {
    const id = r.id('site_id')
    const head = {
      id,
      name: r.text('site_name') || id,
      type: r.text('type').toLowerCase(),
      city: r.text('city'),
      lat: r.number('lat'),
      lon: r.number('lon'),
      openingLiters: r.number('opening_liters'),
    }
    const price = {
      fuel: r.text('fuel_type'),
      list: r.number('list_price_brl'),
      agreed: r.number('agreed_price_brl'),
      agreedFrom: r.date('agreed_from'),
      agreedTo: r.date('agreed_to'),
    }
    if (r.failed) return
    const site = sites.get(id) ?? { ...head, prices: [] }
    site.prices.push(price)
    sites.set(id, site)
  })

  const events: FleetEvent[] = []
  const seen = new Set<string>()
  let badEvents = lines!.bad
  for (const raw of lines!.rows) {
    const event = toEvent(raw)
    if (!event) badEvents++
    else if (!seen.has(event.id)) {
      // The same event can be delivered twice. It counts once.
      seen.add(event.id)
      events.push(event)
    }
  }
  count(EVENTS, badEvents)
  if (!events.length) return { ok: false, problems: [{ kind: 'no-rows', file: EVENTS }] }

  return {
    ok: true,
    dataset: { fleets, vehicles, cards, assignments, sites: [...sites.values()], policies, events },
    skipped: skipped.filter((s) => s.count > 0),
    missingOptional: byName.has(OPTIONAL) ? [] : [OPTIONAL],
    unknownRules: [...new Set(policies.map((p) => p.rule))].filter((r) => !KNOWN_RULES.includes(r)),
  }
}

type Row = Record<string, string>

function readCsv(text: string): { header: string[]; rows: Row[]; bad: number } {
  const parsed = Papa.parse<string[]>(text.replace(/^\uFEFF/, ''), { skipEmptyLines: 'greedy' })
  const [first = [], ...body] = parsed.data
  const header = first.map((h) => h.trim())
  const rows: Row[] = []
  let bad = 0
  for (const cells of body) {
    // More or fewer cells than the header: the values would land in the wrong column.
    if (cells.length !== header.length) bad++
    else rows.push(Object.fromEntries(header.map((h, i) => [h, cells[i].trim()])))
  }
  return { header, rows, bad }
}

const DATE = /^\d{4}-\d{2}-\d{2}/
const isDate = (text: string) => DATE.test(text) && !Number.isNaN(Date.parse(text))

/** Reads one row and remembers if any value was unusable. */
class Reader {
  failed = false
  constructor(private row: Row) {}
  text(column: string) {
    return this.row[column] ?? ''
  }
  id(column: string) {
    const value = this.text(column)
    if (!value) this.failed = true
    return value
  }
  number(column: string) {
    const value = this.text(column)
    if (!value) return null
    const n = Number(value)
    if (!Number.isFinite(n)) this.failed = true
    return n
  }
  date(column: string) {
    const value = this.text(column)
    if (!value) return null
    if (!isDate(value)) this.failed = true
    return value
  }
}

function readLines(text: string) {
  const rows: Record<string, unknown>[] = []
  let bad = 0
  for (const line of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    if (!line.trim()) continue
    try {
      const value = JSON.parse(line)
      if (value && typeof value === 'object' && !Array.isArray(value)) rows.push(value)
      else bad++
    } catch {
      bad++
    }
  }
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
    const ofType = rows.filter((r) => r.type === type)
    if (!ofType.length) continue
    for (const field of Object.keys(fields)) {
      if (!ofType.some((r) => field in ((r.data as object) ?? {}))) {
        problems.push({ kind: 'missing-column', file: EVENTS, column: `${type} · data.${field}` })
      }
    }
  }
  return problems
}

function toEvent(raw: Record<string, unknown>): FleetEvent | null {
  const text = (field: string) => (raw[field] == null ? '' : String(raw[field]))
  const data = raw.data
  if (!text('event_id') || !text('type') || !isDate(text('occurred_at')) || !isDate(text('available_at'))) return null
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  for (const [field, kind] of Object.entries(DATA_FIELDS[text('type')] ?? {})) {
    if (kind === 'number' && !Number.isFinite((data as Record<string, unknown>)[field])) return null
  }
  return {
    id: text('event_id'),
    source: text('source'),
    type: text('type'),
    operationId: text('operation_id'),
    fleetId: text('fleet_id'),
    vehicleId: text('vehicle_id'),
    driverId: text('driver_id'),
    cardId: text('credential_id'),
    siteId: text('site_id'),
    occurredAt: text('occurred_at'),
    availableAt: text('available_at'),
    data: data as Record<string, unknown>,
  }
}
