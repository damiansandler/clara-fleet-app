import { expect, test } from 'vitest'
import { pathOf } from '../src/closing/path'
import { buildModel } from '../src/data/model'
import type { Operation } from '../src/data/operations'
import { filesIn, read, SAMPLE_DIR } from './helpers'

const operations = buildModel(read(filesIn(SAMPLE_DIR)).dataset).purchases.map((p) => p.op)
const kinds = (op: Operation) => pathOf(op).map((s) => s.kind)
const complete = operations.find((o) => o.id === 'OP010001')!

test('in every purchase, the dates go in order and what is still to come goes last', () => {
  for (const op of operations) {
    const steps = pathOf(op)
    const dates = steps.slice(op.request ? 0 : 1).map((s) => (s.at ? Date.parse(s.at) : Infinity))
    expect(dates.every((d, i) => !i || d >= dates[i - 1]), op.id).toBe(true)
    expect(steps.filter((s) => s.kind === 'adjustment')).toHaveLength(op.adjustments.length)
  }
})

test('the receipt and the invoice come before the charge that arrives the next night', () => {
  const at = (hour: string) => `2026-03-${hour}:00-03:00`
  const op: Operation = {
    ...complete,
    request: { ...complete.request!, at: at('15T23:00') },
    authorization: { ...complete.authorization!, approved: true, at: at('15T23:02') },
    receipt: { ...complete.receipt!, at: at('15T23:06') },
    invoice: { ...complete.invoice!, at: at('16T13:20') },
    clearing: { ...complete.clearing!, at: at('16T21:30') },
    adjustments: [],
    reversal: null,
  }
  expect(kinds(op)).toEqual(['request', 'authorization', 'receipt', 'invoice', 'charge'])
  expect(kinds({ ...op, request: null, receipt: null })).toEqual(['request', 'authorization', 'invoice', 'charge', 'receipt'])
  const declined = { ...op, authorization: { ...op.authorization!, approved: false }, receipt: null, invoice: null, clearing: null }
  expect(kinds(declined)).toEqual(['request', 'authorization'])
})
