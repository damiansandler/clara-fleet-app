import type { Decision, FindingCode } from './decide'
import type { NewRequest } from './new-request'

/** Why a person decided something: one of the offered reasons, or their own words. */
export interface Reason {
  code: string
  text?: string
}

/** Rejections an Admin can let through once. The others need the data or the request to be corrected first. */
export const EXCEPTIONS: FindingCode[] = ['card-limit', 'blocked-site', 'fillups-per-day']

/** If there are several reasons to reject, all of them have to admit an exception. */
export const admitsException = (d: Decision) =>
  d.outcome === 'rejected' && d.findings.every((f) => f.action !== 'reject' || EXCEPTIONS.includes(f.code))

export type Stage = 'approved' | 'rejected' | 'asked' | 'granted' | 'denied'

/** Where a request stands. The decision of the rules is never rewritten. */
export function stageOf(r: NewRequest): Stage {
  if (r.decision.outcome !== 'rejected') return 'approved'
  if (r.answer) return r.answer.granted ? 'granted' : 'denied'
  return r.asked ? 'asked' : 'rejected'
}

/** The driver can pay it, so it counts as a purchase for the next request. */
export const canPay = (r: NewRequest) => ['approved', 'granted'].includes(stageOf(r))

export function askException(r: NewRequest, reason: Reason, at: string): NewRequest {
  return stageOf(r) === 'rejected' && admitsException(r.decision) ? { ...r, asked: { reason, at } } : r
}

/** The Admin can also authorize a rejected request nobody asked about, for example after a call. */
export function answerException(r: NewRequest, granted: boolean, reason: Reason, at: string): NewRequest {
  const open = ['rejected', 'asked'].includes(stageOf(r)) && admitsException(r.decision)
  return open ? { ...r, answer: { granted, reason, at } } : r
}
