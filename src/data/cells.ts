/** How a spreadsheet writes numbers and dates when it saves the files again. */

const PLAIN = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i

/**
 * 6.15 · 6,15 · 1.234,56 · 1,234.56. Null if it isn't a number.
 * 1,234 can be two different numbers: it is only read where the comma is known to mark the decimals.
 */
export function toNumber(text: string, decimalComma: boolean): number | null {
  const clean = text.trim()
  if (PLAIN.test(clean)) return Number(clean)
  if (/^[+-]?\d{1,3}(,\d{3})+\.\d+$/.test(clean)) return Number(clean.replace(/,/g, ''))
  if (/^[+-]?(\d+|\d{1,3}(\.\d{3})+),\d+$/.test(clean)) {
    const ambiguous = /^[+-]?\d{1,3},\d{3}$/.test(clean)
    if (decimalComma || !ambiguous) return Number(clean.replace(/\./g, '').replace(',', '.'))
  }
  return null
}

/** Which one goes first in 15/03/2026 */
export type DateOrder = 'day-first' | 'month-first'

const SLASHES = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?:\s.*)?$/

/** A number above 12 can only be a day. If no date has one, the day goes first, as in Brazil. */
export function dateOrder(texts: string[]): DateOrder {
  let monthFirst = false
  for (const text of texts) {
    const found = text.match(SLASHES)
    if (!found) continue
    if (Number(found[1]) > 12) return 'day-first'
    if (Number(found[2]) > 12) monthFirst = true
  }
  return monthFirst ? 'month-first' : 'day-first'
}

/** 15/03/2026 as 2026-03-15. Null if there is no such day. */
export function isoDate(text: string, order: DateOrder): string | null {
  const found = text.trim().match(SLASHES)
  if (!found) return null
  const [day, month] = order === 'day-first' ? [found[1], found[2]] : [found[2], found[1]]
  const year = found[3].length === 2 ? `20${found[3]}` : found[3]
  const iso = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
  const date = new Date(`${iso}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso) ? iso : null
}

/** Marks that aren't seen but make two equal texts different, or turn a name around on the screen. */
const INVISIBLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF\p{Cs}]/gu
export const cleanText = (text: string) => text.replace(INVISIBLE, '').trim()

/** No amount, distance or volume of a fleet gets near it. A bigger one is a mistake, and would hide all the others. */
export const TOO_BIG = 1e9

const DATE = /^(\d{4}-\d{2}-\d{2})(?:[T ]\d{2}:\d{2}(?::\d{2}(?:[.,]\d+)?)?\s?(?:Z|[+-]\d{2}:?\d{2})?)?$/i

/** A day of the calendar, with or without a time: February 30 isn't one. */
export function isDate(text: string) {
  const day = text.match(DATE)?.[1]
  if (!day || Number.isNaN(Date.parse(text))) return false
  const date = new Date(`${day}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day)
}
