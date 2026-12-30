import { KNOWN_RULES } from '../rules/policies'
import { cleanText } from './cells'

/** Something the files bring and the app doesn't know. It's never ignored in silence: the upload names it and says what happens. */
export type UnknownKind =
  | 'rule' | 'action' | 'event' | 'currency' | 'amounts'
  | 'vehicle-status' | 'card-status' | 'shift' | 'site-type' | 'column' | 'file'

export interface Unknown {
  kind: UnknownKind
  name: string
  file: string
  /** Rows that bring it */
  count: number
  /** How it came the first time, cut short */
  sample: string
}

/** Columns the case's files bring and no screen uses. */
const UNUSED_COLUMNS: Record<string, string[]> = {
  'fleets.csv': ['tax_id', 'segment', 'signed_on', 'eligible_vehicles', 'credit_limit_brl', 'guarantee'],
  'credentials.csv': ['form', 'last4', 'printed_plate', 'issued_on', 'delivered_on', 'pin_ref'],
  'sites.csv': ['merchant_category', 'tank_capacity_l'],
  'policies.csv': ['unit'],
}
/** The same, inside `data` in events.jsonl. */
const UNUSED_DATA: Record<string, string[]> = {
  fillup_request: ['offline'],
  telematics: ['odometer_km'],
  receipt: ['confidence', 'text'],
  reversal: ['amount_brl', 'network_ref'],
  adjustment: ['reason'],
  fiscal_doc: ['liters', 'status'],
  toll: ['amount_brl', 'plaza'],
  maintenance: ['kind', 'labor_brl', 'parts_brl'],
}

/** The words the app understands, where another one would change what it does. */
const WORDS: { file: string; column: string; kind: UnknownKind; known: string[] }[] = [
  { file: 'vehicles.csv', column: 'status', kind: 'vehicle-status', known: ['active', 'retired'] },
  { file: 'credentials.csv', column: 'status', kind: 'card-status', known: ['active', 'blocked'] },
  { file: 'assignments.csv', column: 'shift', kind: 'shift', known: ['any', 'day', 'night'] },
  { file: 'sites.csv', column: 'type', kind: 'site-type', known: ['station', 'tank'] },
]
const ACTIONS = ['block', 'review', 'parameter', 'warn', 'alert']

const CURRENCY = ['currency', 'currency_code', 'moneda', 'moeda']
const REAIS = ['', 'BRL', 'R$', 'REAL', 'REAIS', 'REALES']

/** The currency an event says its amounts are in, or null if they are reais. */
export function otherCurrency(raw: Record<string, unknown>): string | null {
  const data = (raw.data && typeof raw.data === 'object' ? raw.data : {}) as Record<string, unknown>
  for (const from of [data, raw]) {
    for (const field of CURRENCY) {
      const value = Object.hasOwn(from, field) && typeof from[field] === 'string' ? cleanText(from[field]).toUpperCase() : ''
      if (!REAIS.includes(value)) return cut(value, 20)
    }
  }
  return null
}

const ORDER: UnknownKind[] = [
  'rule', 'action', 'currency', 'amounts', 'event', 'vehicle-status', 'card-status', 'shift', 'site-type', 'column', 'file',
]

/** Enough to recognise it. A file made on purpose can bring thousands of them. */
const MOST = 300
const cut = (text: string, most: number) => (text.length > most ? `${text.slice(0, most)}…` : text)

/** The value down to its second level. A file can nest a list inside another without end. */
const glance = (value: unknown, levels = 2): unknown => {
  if (!value || typeof value !== 'object') return value
  if (!levels) return '…'
  if (Array.isArray(value)) return value.slice(0, 3).map((v) => glance(v, levels - 1))
  return Object.fromEntries(Object.entries(value).slice(0, 20).map(([k, v]) => [k, glance(v, levels - 1)]))
}

export class Unknowns {
  private found = new Map<string, Unknown>()

  add(kind: UnknownKind, name: string, file: string, sample: unknown) {
    const key = JSON.stringify([kind, file, name])
    const before = this.found.get(key)
    if (before) before.count++
    else if (this.found.size < MOST) {
      const text = typeof sample === 'string' ? sample : JSON.stringify(glance(sample))
      this.found.set(key, { kind, name: cut(cleanText(name), 60), file, count: 1, sample: cut(cleanText(text), 300) })
    }
  }

  /** A CSV: the columns that aren't used, and the words that aren't understood. */
  table(file: string, used: readonly string[], rows: { cells: Record<string, string> }[]) {
    const known = new Set([...used, ...(UNUSED_COLUMNS[file] ?? [])])
    const words = WORDS.filter((w) => w.file === file)
    for (const { cells } of rows) {
      for (const [column, value] of Object.entries(cells)) {
        if (!column || !value || known.has(column)) continue
        if (!CURRENCY.includes(column)) this.add('column', column, file, value)
        else if (!REAIS.includes(value.toUpperCase())) this.add('amounts', value.toUpperCase(), file, cells)
      }
      for (const { column, kind, known: ok } of words) {
        const word = (cells[column] ?? '').toLowerCase()
        if (word && !ok.includes(word)) this.add(kind, word, file, cells)
      }
      if (file !== 'policies.csv') continue
      const rule = (cells.rule ?? '').toLowerCase()
      const action = (cells.action ?? '').toLowerCase()
      if (rule && !KNOWN_RULES.includes(rule)) this.add('rule', rule, file, cells)
      else if (action && !ACTIONS.includes(action)) this.add('action', action, file, cells)
    }
  }

  /** The fields of an event of a known type that aren't used. */
  fields(file: string, type: string, raw: Record<string, unknown>, top: string[], used: string[], ofItems: string[]) {
    const look = (from: unknown, known: string[], path: string) => {
      if (!from || typeof from !== 'object' || Array.isArray(from)) return
      for (const [field, value] of Object.entries(from)) {
        if (value == null || value === '' || known.includes(field) || CURRENCY.includes(field)) continue
        this.add('column', `${path}${field}`, file, value)
      }
    }
    look(raw, top, '')
    const data = raw.data as Record<string, unknown>
    look(data, [...used, ...(UNUSED_DATA[type] ?? [])], `${type}.`)
    if (Array.isArray(data?.items)) for (const item of data.items) look(item, ofItems, `${type}.items.`)
  }

  /** What changes a decision or a total goes first. */
  list(): Unknown[] {
    return [...this.found.values()].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind))
  }
}

/** Data files that came with the others and the app doesn't open. A note or a picture isn't one. */
export const extraFiles = (names: string[], known: string[]): Unknown[] =>
  [...new Set(names)]
    .filter((name) => /\.(csv|tsv|jsonl?|xlsx?|xml)$/i.test(name) && !known.includes(name))
    .slice(0, MOST)
    .map((name) => ({ kind: 'file', name: cut(cleanText(name), 60), file: cut(cleanText(name), 60), count: 1, sample: '' }))
