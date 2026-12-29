import i18n from '../i18n'

const LOCALES: Record<string, string> = { es: 'es-AR' }
const locale = () => LOCALES[i18n.language] ?? i18n.language

const digits = (n: number, min: number, max: number) =>
  n.toLocaleString(locale(), { minimumFractionDigits: min, maximumFractionDigits: max, useGrouping: 'always' as never })

export const money = (n: number) => `${n < 0 ? '−' : ''}R$ ${digits(Math.abs(n), 2, 2)}`
/** For round values, such as limits: no cents unless there are any */
export const moneyShort = (n: number) => `R$ ${digits(n, n % 1 ? 2 : 0, 2)}`
export const number = (n: number, max = 2, min = 0) => digits(n, min, max)
export const percent = (share: number) => `${digits(share * 100, 1, 1)}%`

/** The dates keep the clock of the files: no conversion to the time zone of whoever is looking. */
export const day = (iso: string) => `${Number(iso.slice(8, 10))}/${Number(iso.slice(5, 7))}`
export const hour = (iso: string) => iso.slice(11, 16)
export const dayHour = (iso: string) => (iso.length > 10 ? `${day(iso)} ${hour(iso)}` : day(iso))
export const longDate = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString(locale(), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })

export function dateRange(from: string, to: string) {
  if (from === to) return i18n.t('units.singleDay', { from: longDate(from) })
  const end = longDate(to)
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

/** Reads what a person types: 1.234,50 · 1234.5 · 56,64 */
export function parseNumber(text: string): number | null {
  let clean = text.trim().replace(/\s/g, '')
  if (clean.includes(',')) clean = clean.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(clean)) clean = clean.replace(/\./g, '')
  return /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : null
}
