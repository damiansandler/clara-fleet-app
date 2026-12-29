import type { Assignment } from '../data/types'

/** Day shift runs from 06:00 to 18:00, as the data dictionary says. */
const inShift = (shift: string, at: string) => {
  if (shift === 'any') return true
  const hour = Number(at.slice(11, 13))
  const day = hour >= 6 && hour < 18
  return shift === 'day' ? day : shift === 'night' ? !day : true
}

export const inForceOn = (a: Assignment, day: string) =>
  (!a.validFrom || a.validFrom.slice(0, 10) <= day) && (!a.validTo || day <= a.validTo.slice(0, 10))

export const isValidAt = (a: Assignment, at: string) => inForceOn(a, at.slice(0, 10)) && inShift(a.shift, at)
