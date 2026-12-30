import { expect, test } from 'vitest'
import { answerException, askException } from '../src/rules/exception'
import type { NewRequest } from '../src/rules/new-request'
import { markNotices, noticesOf, untold } from '../src/rules/notices'

const at = '2026-03-15T23:00:00-03:00'
const why = { code: 'other', text: 'x' }
const request = (n: number, rejected = false): NewRequest => ({
  id: `NUEVO-${n}`, at, cardId: 'C1', vehicleId: 'V1', driverId: 'D1', siteId: 'S1', liters: 10, amount: 60, odometer: null, fuel: 'diesel_s10',
  decision: rejected
    ? { outcome: 'rejected', findings: [{ code: 'card-limit', action: 'reject', value: 60, limit: 50 }] }
    : { outcome: 'approved', findings: [] },
})
const show = (list: NewRequest[]) => noticesOf(list).map((n) => `${n.request.id} ${n.stage}${n.unread ? ' unread' : ''}`)

test('the newest goes first, after whoever waits for an answer', () => {
  const list = [askException(request(1, true), why, at), request(2), { ...request(3), setup: true }, request(10, true)]
  expect(show(list)).toEqual(['NUEVO-1 asked unread', 'NUEVO-10 rejected unread', 'NUEVO-2 approved unread'])
})

test('reading one leaves the others unread, and changes nothing else about the request', () => {
  const list = [request(1), request(2)]
  const read = markNotices(list, ['NUEVO-1'], [])
  expect(show(read)).toEqual(['NUEVO-2 approved unread', 'NUEVO-1 approved'])
  expect(read[0]).toEqual({ ...list[0], seen: 'approved' })
  expect(markNotices(read, ['NUEVO-1'], [])).toBe(read)
})

test('a rejection already read is news again when the driver asks for an authorization', () => {
  const [read] = markNotices([request(1, true)], ['NUEVO-1'], ['NUEVO-1'])
  const asked = askException(read, why, at)
  expect(show([asked])).toEqual(['NUEVO-1 asked unread'])
  expect(untold(noticesOf([asked]))).toHaveLength(1)
})

test('reading a request that waits does not answer it, and answering it leaves nothing to read', () => {
  const [seen] = markNotices([askException(request(1, true), why, at)], ['NUEVO-1'], [])
  expect(show([seen])).toEqual(['NUEVO-1 asked'])
  expect(show([answerException(askException(request(1, true), why, at), true, why, at)])).toEqual(['NUEVO-1 granted'])
})

test('each one pops up once', () => {
  const list = markNotices([request(1), request(2)], [], ['NUEVO-1'])
  expect(untold(noticesOf(list)).map((n) => n.request.id)).toEqual(['NUEVO-2'])
  expect(show(list)).toEqual(['NUEVO-2 approved unread', 'NUEVO-1 approved unread'])
})
