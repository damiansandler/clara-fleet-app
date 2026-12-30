import { readdirSync, readFileSync } from 'node:fs'
import { afterEach, expect, test } from 'vitest'
import { ACCOUNTS } from '../src/closing/entries'
import type { PapersReason, State, VehicleReason } from '../src/closing/labels'
import i18n from '../src/i18n'
import guide from '../src/guide/texts/es.json'
import en from '../src/i18n/en.json'
import es from '../src/i18n/es.json'
import ptBR from '../src/i18n/pt-BR.json'
import { dateRange, day, dayHour, hour, money, number, parseNumber, percent, requestName } from '../src/lib/format'
import type { FindingCode } from '../src/rules/decide'
import { CASES, groupOf } from '../src/rules/demo-cases'
import { EDITABLE } from '../src/rules/overview'
import type { Stage } from '../src/rules/exception'
import type { RuleCode } from '../src/rules/overview'

afterEach(() => i18n.changeLanguage('es'))

/** If a new code is added to the rules and not here, the type check fails. */
const all = <T extends string>(codes: Record<T, true>) => Object.keys(codes) as T[]

const FINDINGS = all<FindingCode>({
  'card-limit': true, 'blocked-site': true, 'fillups-per-day': true, 'tank-liters': true, category: true,
  'card-blocked': true, 'vehicle-retired': true, distance: true, 'hours-between': true, 'high-amount': true,
  efficiency: true, fuel: true, assignment: true, odometer: true, 'no-request': true, 'late-request': true,
})
const RULES = all<RuleCode>({
  'card-limit': true, 'blocked-site': true, 'fillups-per-day': true, 'tank-liters': true, category: true,
  'card-blocked': true, 'vehicle-retired': true, distance: true, 'hours-between': true, 'high-amount': true,
  efficiency: true, fuel: true, assignment: true, odometer: true, price: true, 'tank-tolerance': true,
})
const PAPERS = all<PapersReason>({ amount: true, 'repeated-invoice': true, shop: true, 'no-charge': true, 'no-documents': true })
const VEHICLE = all<VehicleReason>({ 'no-request': true, 'unclear-receipt': true, plate: true, retired: true, fuel: true, 'receipt-fuel': true })
const STAGES = all<Stage>({ approved: true, rejected: true, asked: true, granted: true, denied: true })
const STATES = all<State>({ review: true, waiting: true, ready: true, void: true })

test('every code the rules can return has its words', () => {
  const keys = [
    ...FINDINGS.flatMap((c) => [`finding.${c}.title`, `finding.${c}.text`]),
    ...['card-blocked', 'vehicle-retired'].map((c) => `finding.${c}.textSince`),
    ...Object.keys(es.reject).flatMap((c) => [`reject.${c}.why`, `reject.${c}.do`]),
    ...RULES.map((c) => `rules.name.${c}`),
    ...[...PAPERS, ...VEHICLE, 'assignment'].map((c) => `reason.${c}`),
    ...STATES.map((c) => `state.${c}`),
    ...CASES.flatMap((c) => [`driver.case.${c}`, `driver.group.${groupOf(c)}`]),
    ...STAGES.flatMap((c) => [`state.${c}`, `help.${c}`, `driver.${c}`, `driver.${c}Text`, `notices.${c}`]),
    ...Object.keys(ACCOUNTS).map((c) => `closing.accounts.${c}`),
    ...Object.values(EDITABLE).flat().map((c) => `ruleEdit.label.${c}`),
  ]
  expect(keys.filter((k) => !i18n.exists(k))).toEqual([])
})

test('every rule that can reject a request tells the driver why and what to do', () => {
  const never = ['fuel', 'assignment', 'odometer', 'no-request', 'late-request']
  expect(Object.keys(es.reject).sort()).toEqual(FINDINGS.filter((c) => !never.includes(c)).sort())
})

test('amounts, numbers and dates are written the way they are read in Spanish', () => {
  expect(money(277165.74)).toBe('R$ 277.165,74')
  expect(money(-39.76)).toBe('−R$ 39,76')
  expect(money(1240)).toBe('R$ 1.240,00')
  expect(number(56.64)).toBe('56,64')
  expect(percent(0.937)).toBe('93,7%')
  expect(day('2026-03-02T23:30:00-03:00')).toBe('2/3')
  expect(hour('2026-03-02T23:30:00-03:00')).toBe('23:30')
  expect(dateRange('2026-03-02', '2026-03-15')).toBe('del 2 al 15 de marzo de 2026')
})

test('understands the numbers a person types', () => {
  const typed = { '1.234,50': 1234.5, '1234.5': 1234.5, '56,64': 56.64, '1.500': 1500, '23.500': 23500, ' 200 ': 200, '0,5': 0.5 }
  for (const [text, value] of Object.entries(typed)) expect(parseNumber(text), text).toBe(value)
  for (const text of ['', 'abc', '-5', '1,2,3', '12 litros', 'NaN']) expect(parseNumber(text), text).toBeNull()
})

/** Every text with its place, and the values it needs. */
const texts = (node: unknown, path = ''): [string, string][] =>
  typeof node === 'string' ? [[path, node]] : Object.entries(node as object).flatMap(([k, v]) => texts(v, `${path}/${k}`))
const needs = (text: string) => [...text.matchAll(/{{\w+}}|<\/?\d>/g)].map((m) => m[0]).sort()

test('the three languages have the same texts, with the same values inside', () => {
  const spanish = texts(es)
  for (const other of [texts(en), texts(ptBR)]) {
    expect(other.map(([k]) => k).sort()).toEqual(spanish.map(([k]) => k).sort())
    const by = new Map(other)
    expect(spanish.filter(([k, v]) => needs(v).join() !== needs(by.get(k)!).join())).toEqual([])
    expect(other.filter(([, v]) => !v.trim())).toEqual([])
  }
})

test('English and Portuguese write amounts, dates and plurals their own way', async () => {
  await i18n.changeLanguage('en')
  expect(money(277165.74)).toBe('R$ 277,165.74')
  expect(percent(0.937)).toBe('93.7%')
  expect(day('2026-03-09')).toBe('Mar 9')
  expect(dayHour('2026-03-02T23:30:00-03:00')).toBe('Mar 2, 23:30')
  expect(dateRange('2026-03-02', '2026-03-15')).toBe('from March 2 to March 15, 2026')
  expect(dateRange('2025-12-30', '2026-01-02')).toBe('from December 30, 2025 to January 2, 2026')
  expect(i18n.t('units.purchases', { count: 1, n: 1 })).toBe('1 fill-up')
  expect(requestName('NUEVO-3')).toBe('NEW-3')
  expect(requestName('OP010001')).toBe('OP010001')
  await i18n.changeLanguage('pt-BR')
  expect(money(277165.74)).toBe('R$ 277.165,74')
  expect(day('2026-03-09')).toBe('9/3')
  expect(dateRange('2026-03-02', '2026-03-15')).toBe('de 2 a 15 de março de 2026')
  expect(i18n.t('units.vehicles', { count: 85, n: 85 })).toBe('85 veículos')
})

test('in English the dot marks the decimals, and a number already typed keeps its meaning', () => {
  const typed = { '1,234.50': 1234.5, '1,500': 1500, '1.500': 1.5, '56.64': 56.64, '56,64': 56.64, '123,456': 123456 }
  for (const [text, value] of Object.entries(typed)) expect(parseNumber(text, 'en'), text).toBe(value)
  expect(parseNumber('123.456', 'es')).toBe(123456)
})

test('the Spanish texts say "tú", which is also read in Mexico', () => {
  const words = /(?<![\p{L}])(vos|sos|acá|patentes?|\p{L}*(?:[^aeiou\W]ás|[^aeiou\W]és|ís|[^aeiou\W]á))(?![\p{L}])/giu
  const fine = ['estás', 'más', 'después', 'está', 'atrás', 'país', 'además', 'pasará', 'demás', 'inglés']
  expect([...texts(es), ...texts(guide)].flatMap(([, v]) => v.match(words) ?? []).filter((w) => !fine.includes(w.toLowerCase()))).toEqual([])
})

test('every text a screen asks for by name exists, and the ones with a plural get their count', () => {
  const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f))
  const has = (key: string) => key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], es) !== undefined
  const wrong: string[] = []
  for (const f of files) {
    for (const [, key, rest] of readFileSync(`src/${f}`, 'utf8').matchAll(/\bt\('([\w.-]+)'([^;]{0,160})/g)) {
      if (has(key)) continue
      if (!has(`${key}_other`) || !/count/.test(rest)) wrong.push(`${f}: ${key}`)
    }
  }
  expect(wrong).toEqual([])
})
