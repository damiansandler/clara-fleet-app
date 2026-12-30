import i18n from '../i18n'
import { NEW } from '../rules/new-request'

const LOCALES: Record<string, string> = { es: 'es-AR', en: 'en-US' }
const locale = () => LOCALES[i18n.language] ?? i18n.language
const english = () => i18n.language === 'en'

const digits = (n: number, min: number, max: number) =>
  n.toLocaleString(locale(), { minimumFractionDigits: min, maximumFractionDigits: max, useGrouping: 'always' as never })

export const money = (n: number) => `${n < 0 ? '−' : ''}R$ ${digits(Math.abs(n), 2, 2)}`
/** For round values, such as limits: no cents unless there are any */
export const moneyShort = (n: number) => `R$ ${digits(n, n % 1 ? 2 : 0, 2)}`
export const number = (n: number, max = 2, min = 0) => digits(n, min, max)
export const percent = (share: number) => `${digits(share * 100, 1, 1)}%`

/** The dates keep the clock of the files: no conversion to the time zone of whoever is looking. */
export const day = (iso: string) =>
  // In English, 9/3 could be March or September.
  english() ? written(iso, { day: 'numeric', month: 'short' }) : `${Number(iso.slice(8, 10))}/${Number(iso.slice(5, 7))}`
export const hour = (iso: string) => iso.slice(11, 16)
export const dayHour = (iso: string) => (iso.length > 10 ? `${day(iso)}${english() ? ',' : ''} ${hour(iso)}` : day(iso))
const written = (iso: string, parts: Intl.DateTimeFormatOptions) =>
  new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString(locale(), { ...parts, timeZone: 'UTC' })
export const longDate = (iso: string) => written(iso, { day: 'numeric', month: 'long', year: 'numeric' })
export const longMonth = (iso: string) => written(iso, { month: 'long', year: 'numeric' })
export const shortMonth = (iso: string) => written(iso, { month: 'short', year: '2-digit' })

export function dateRange(from: string, to: string) {
  if (from === to) return i18n.t('units.singleDay', { from: longDate(from) })
  const end = longDate(to)
  if (english() && from.slice(0, 4) === to.slice(0, 4)) {
    return i18n.t('units.range', { from: written(from, { day: 'numeric', month: 'long' }), to: end })
  }
  if (from.slice(0, 7) === to.slice(0, 7)) return i18n.t('units.range', { from: Number(from.slice(8, 10)), to: end })
  return i18n.t('units.range', { from: longDate(from), to: end })
}

export function list(items: string[]) {
  if (items.length < 2) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} ${i18n.t('app.and')} ${items.at(-1)}`
}

export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** A code from the files, in words if the app knows it and as it came if it doesn't. */
export const word = (group: 'fuel' | 'category' | 'channel', code: string) =>
  i18n.t(`${group}.${code}`, { defaultValue: code })

/**
 * Reads what a person types: 1.234,50 · 1234.5 · 56,64. In English, the dot and the comma swap roles.
 * A decimal written the other way is understood too, unless it can be a thousand.
 */
export function parseNumber(text: string, language = i18n.language): number | null {
  const swap = (s: string) => s.replace(/[.,]/g, (c) => (c === '.' ? ',' : '.'))
  let clean = text.trim().replace(/\s/g, '')
  if (language === 'en') clean = swap(clean)
  if (clean.includes(',')) clean = clean.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(clean)) clean = clean.replace(/\./g, '')
  return /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : null
}

/** The number of a request made in the demo. It is stored in one way and shown in the language in use. */
export const requestName = (id: string) =>
  id.startsWith(NEW) ? i18n.t('purchases.newId', { n: id.slice(NEW.length) }) : id
