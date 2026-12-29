import type { TFunction } from 'i18next'
import { day, dayHour, money, number, word } from '@/lib/format'
import type { Finding } from '@/rules/decide'

const MONEY = new Set(['card-limit', 'high-amount'])

/** The values of a finding, ready to go into a sentence. */
function values(f: Finding) {
  const show = (n?: number) =>
    n == null ? '' : MONEY.has(f.code) ? money(n) : number(n, f.code === 'efficiency' ? 0 : f.code === 'tank-liters' ? 2 : 1)
  const isWord = f.code === 'fuel' || f.code === 'category'
  return {
    value: show(f.value),
    limit: show(f.limit),
    extra: f.extra == null ? '' : number(f.extra, 0),
    max: f.limit != null && f.extra != null ? number((f.limit * f.extra) / 100, 1) : '',
    text: isWord ? word(f.code as 'fuel' | 'category', f.text ?? '') : (f.text ?? ''),
    date: f.text && f.code === 'card-blocked' ? dayHour(f.text) : f.text && f.code === 'vehicle-retired' ? day(f.text) : '',
  }
}

export const findingTitle = (t: TFunction, f: Finding) => t(`finding.${f.code}.title`)

/** For the Admin: what happened, with its numbers. */
export function findingText(t: TFunction, f: Finding) {
  const v = values(f)
  return t(`finding.${f.code}.${v.date ? 'textSince' : 'text'}`, v)
}

/** For the Driver: why it was rejected and what they can do. */
export const rejectWhy = (t: TFunction, f: Finding) => t(`reject.${f.code}.why`, values(f))
export const rejectDo = (t: TFunction, f: Finding) => t(`reject.${f.code}.do`, values(f))
