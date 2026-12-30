import { expect, test } from 'vitest'
import { entries } from '../src/closing/entries'
import { waitsFor } from '../src/closing/pending'
import { transactions } from '../src/closing/transactions'
import { buildModel, type Model, withWork } from '../src/data/model'
import { emptyWork, withoutMarks } from '../src/data/storage'
import { spending } from '../src/metrics/spending'
import { findDemoCases, runCase } from '../src/rules/demo-cases'
import { evidenceOf } from '../src/rules/evidence'
import { answerException, askException } from '../src/rules/exception'
import type { NewRequest } from '../src/rules/new-request'
import { OUTCOMES, outcomesFor, unpaid, withPayment } from '../src/rules/payment'
import { usualStation } from '../src/rules/new-request'
import { filesIn, read, SAMPLE_DIR } from './helpers'

const model = buildModel(read(filesIn(SAMPLE_DIR)).dataset)
const none = { values: {}, sites: {} }
const cases = findDemoCases(model)
const send = (code: string) => runCase(model, cases.find((c) => c.code === code)!, [], {}).request
const on = (...requests: NewRequest[]): Model => withWork(model, [], none, undefined, requests)
const why = { code: 'called' }

test('a paid request is one more purchase, with the same number and ready for accounting', () => {
  const request = send('approved')
  const paid = withPayment(model, request)
  const now = on(paid)
  expect(now.purchases).toHaveLength(model.purchases.length + 1)
  expect(now.byId.get(request.id)).toMatchObject({ state: 'ready', amount: request.amount, stage: 'approved', labels: { papers: 'match', vehicle: 'confirmed' } })
  expect(unpaid([paid])).toEqual([])

  const lines = entries(now, model.period).filter((l) => l.purchaseId === request.id)
  expect(lines.map((l) => [l.account, l.amount])).toEqual([['fuel', request.amount], ['credit', -request.amount]])
  const total = (m: Model) => spending(m.data, m.purchases.map((p) => p.op), new Map(), model.period).total
  expect(total(now) - total(model)).toBeCloseTo(request.amount, 2)
})

test('in Reports it is the same row before and after paying', () => {
  const request = send('approved')
  const row = (r: NewRequest) => transactions(on(r), [r], model.period).filter((x) => x.id === r.id)
  const [before, ...more] = row(request)
  const [after, ...rest] = row(withPayment(model, request))
  expect([more, rest]).toEqual([[], []])
  expect(before).toMatchObject({ charged: null, papers: ['no-charge'] })
  expect(after).toEqual({ ...before, charged: request.amount, papers: 'match', invoice: 'DEMO-1' })
})

test('only what the driver could pay gets a payment, and an authorized exception keeps saying so', () => {
  const rejected = send('blocked-site')
  expect(withPayment(model, rejected)).toBe(rejected)
  const granted = answerException(askException(rejected, why, rejected.at), true, why, rejected.at)
  const paid = withPayment(model, granted)
  expect(on(paid).byId.get(paid.id)?.stage).toBe('granted')
  expect(transactions(on(paid), [paid], model.period).find((x) => x.id === paid.id)?.decision).toBe('granted')
})

test('paying changes neither the station offered nor the test cases', () => {
  const requests = cases.map((c) => withPayment(model, runCase(model, c, [], {}).request))
  const now = on(...requests)
  expect(findDemoCases(now)).toEqual(cases)
  const { cardId, fuel } = requests[0]
  expect(usualStation(now, cardId, fuel)?.id).toBe(usualStation(model, cardId, fuel)?.id)
})

test('what was marked about a request goes away with it, because the next one can take its number', () => {
  const work = { ...emptyWork(), reviewed: ['NUEVO-1', 'OP010001'], receiptAsks: ['NUEVO-1'] }
  expect(withoutMarks(work, ['NUEVO-1'])).toEqual({ ...emptyWork(), reviewed: ['OP010001'] })
})

test('each outcome ends where it says', () => {
  const request = send('approved')
  const end = (o: (typeof OUTCOMES)[number]) => on(withPayment(model, request, o)).byId.get(request.id)!
  expect(outcomesFor(model, request)).toEqual([...OUTCOMES])
  expect(Object.fromEntries(OUTCOMES.map((o) => [o, waitsFor(end(o)) ?? end(o).state]))).toEqual({
    complete: 'ready', 'no-charge': 'charge', 'no-documents': 'documents', amount: 'review', shop: 'review', plate: 'review',
    twice: 'ready', cancelled: 'void',
  })
  expect(end('amount').settled.open).toEqual(['amount'])
  expect(end('amount').labels.difference).toBeGreaterThan(0)
  expect(end('shop').settled.open).toEqual(['shop'])
  expect(end('plate').settled.open).toEqual(['vehicle'])
  expect(end('plate').labels.vehicleReasons).toEqual(['plate'])
})

test('a charge that arrived twice counts once, and a cancelled one or without a charge adds nothing', () => {
  const request = send('approved')
  const total = (o?: (typeof OUTCOMES)[number]) => {
    const m = o ? on(withPayment(model, request, o)) : model
    return spending(m.data, m.purchases.map((p) => p.op), new Map(), model.period).total
  }
  expect(total('twice') - total()).toBeCloseTo(request.amount, 2)
  expect(total('cancelled')).toBeCloseTo(total(), 2)
  expect(total('no-charge')).toBeCloseTo(total(), 2)
})

test('when what was missing arrives, it is ready with the same number', () => {
  const waiting = withPayment(model, send('approved'), 'no-charge')
  const done = withPayment(model, waiting, 'complete')
  expect(done).toMatchObject({ id: waiting.id, outcome: 'complete' })
  expect(on(done).byId.get(done.id)?.state).toBe('ready')
})

test('the price per liter says what was paid, so it never contradicts a difference with the papers', () => {
  const request = send('approved')
  const price = (o: (typeof OUTCOMES)[number]) => {
    const now = on(withPayment(model, request, o))
    return evidenceOf(now, now.byId.get(request.id)!).price
  }
  expect(price('complete')).toMatchObject({ from: 'receipt', state: 'same', extra: 0 })
  expect(price('amount')).toMatchObject({ from: 'charge', state: 'same', extra: 0 })
  expect(price('shop')).toMatchObject({ from: 'receipt', state: 'same', extra: 0 })
  // In the files: charged R$ 184.06 for 28.76 liters, with a receipt for R$ 144.30
  const inFiles = evidenceOf(model, model.byId.get('OP010034')!).price
  expect(inFiles).toMatchObject({ from: 'charge' })
  expect('paid' in inFiles && inFiles.paid).toBeCloseTo(6.4, 2)
})
