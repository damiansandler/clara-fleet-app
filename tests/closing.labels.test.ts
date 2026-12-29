import { expect, test } from 'vitest'
import { buildModel } from '../src/data/model'
import { round2 } from '../src/data/operations'
import { filesIn, read, SAMPLE_DIR } from './helpers'

const { purchases, byId } = buildModel(read(filesIn(SAMPLE_DIR)).dataset)
const count = (values: string[]) =>
  values.reduce<Record<string, number>>((m, v) => ({ ...m, [v]: (m[v] ?? 0) + 1 }), {})
const amount = (state: string) => round2(purchases.filter((p) => p.state === state).reduce((s, p) => s + p.amount, 0))

test('27 to review, 7 waiting, 286 ready and 2 cancelled', () => {
  expect(count(purchases.map((p) => p.state))).toEqual({ review: 27, waiting: 7, ready: 286, void: 2 })
  expect(amount('review')).toBe(28473.55)
  expect(amount('waiting')).toBe(7231.49)
})

test('each purchase to review has a single reason, as in the PRD', () => {
  const review = purchases.filter((p) => p.state === 'review').flatMap((p) => [...p.labels.papersReasons, ...p.labels.vehicleReasons])
  expect(count(review)).toEqual({
    'no-request': 10,
    plate: 3,
    'repeated-invoice': 3,
    shop: 3,
    amount: 2,
    retired: 2,
    assignment: 2,
    fuel: 2,
  })
})

test('what is missing: 3 charges and 4 with no documents', () => {
  expect(count(purchases.filter((p) => p.state === 'waiting').flatMap((p) => p.labels.papersReasons))).toEqual({
    'no-charge': 3,
    'no-documents': 4,
  })
})

test('the papers can match and the vehicle still be in doubt', () => {
  expect(byId.get('OP010250')!.labels).toMatchObject({ papers: 'match', vehicle: 'doubt', vehicleReasons: ['retired'] })
})

test('an unexplained difference is shown, and one explained by an adjustment is not', () => {
  expect(byId.get('OP010034')!.labels).toMatchObject({ papersReasons: ['amount'], difference: 39.76 })
  expect(byId.get('OP010084')!.labels.difference).toBe(74.18)
  expect(byId.get('OP010186')!.labels).toMatchObject({ papers: 'match', difference: 0 })
})

test('without a request, the app says which vehicles the card could be used with', () => {
  const options = purchases.filter((p) => p.labels.vehicleReasons.includes('no-request')).map((p) => p.labels.candidates.length)
  expect(count(options.map(String))).toEqual({ 1: 6, 2: 4 })
})
