import { expect, test } from 'vitest'
import { labelOperations } from '../src/closing/labels'
import { buildModel } from '../src/data/model'
import { round2 } from '../src/data/operations'
import { lookup } from '../src/rules/decide'
import { Positions } from '../src/rules/history'
import { filesIn, read, SAMPLE_DIR } from './helpers'

const { purchases, byId } = buildModel(read(filesIn(SAMPLE_DIR)).dataset)
const count = (values: string[]) =>
  values.reduce<Record<string, number>>((m, v) => ({ ...m, [v]: (m[v] ?? 0) + 1 }), {})
const amount = (state: string) => round2(purchases.filter((p) => p.state === state).reduce((s, p) => s + p.amount, 0))

test('25 to review, 7 waiting, 288 ready and 2 cancelled', () => {
  expect(count(purchases.map((p) => p.state))).toEqual({ review: 25, waiting: 7, ready: 288, void: 2 })
  expect(amount('review')).toBe(25974.54)
  expect(amount('waiting')).toBe(7231.49)
})

test('each purchase to review has a single reason, as in the PRD', () => {
  const review = purchases.filter((p) => p.state === 'review').flatMap((p) => [...p.labels.papersReasons, ...p.labels.vehicleReasons, ...(p.labels.card ? ['assignment'] : [])])
  expect(count(review)).toEqual({
    'no-request': 10,
    plate: 3,
    'repeated-invoice': 3,
    shop: 3,
    amount: 2,
    retired: 2,
    assignment: 2,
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

test('a request with another fuel is ready by itself when the receipt confirms the vehicle and its fuel', () => {
  const noted = purchases.filter((p) => p.labels.fuelNote)
  expect(noted.map((p) => p.op.id)).toEqual(['OP010267', 'OP010299'])
  for (const p of noted) {
    expect(p).toMatchObject({ state: 'ready', labels: { vehicle: 'confirmed', fuelNote: { asked: 'gasoline', receipt: 'diesel_s10' } } })
  }
})

test('if the receipt has another fuel, or nothing confirms it, it has to be reviewed', () => {
  const look = lookup(read(filesIn(SAMPLE_DIR)).dataset)
  const { op } = byId.get('OP010299')!
  const label = (receipt: typeof op.receipt) => labelOperations([{ ...op, receipt }], look, new Positions([])).get(op.id)!
  const items = [{ name: 'GASOLINA COMUM', category: 'fuel', liters: 10, amount: 60 }]
  expect(label({ ...op.receipt!, items }).vehicleReasons).toEqual(['receipt-fuel'])
  expect(label({ ...op.receipt!, plate: '' }).vehicleReasons).toEqual(['fuel'])
  expect(label(null).vehicleReasons).toEqual(['fuel'])
})

test("paying with somebody else's card is about the card: the vehicle is confirmed", () => {
  const list = purchases.filter((p) => p.labels.card)
  expect(list.map((p) => [p.op.id, p.labels.vehicle, p.labels.card!.owners])).toEqual([
    ['OP010235', 'confirmed', ['Fábio Pires']],
    ['OP010273', 'confirmed', ['Leandro Moraes']],
  ])
})

test('without a request or a plate, it suggests a vehicle and says why and how sure it is', () => {
  const list = purchases.filter((p) => p.labels.vehicleReasons.includes('no-request'))
  const by = (why: string) => list.filter((p) => p.labels.suggestion?.why === why).map((p) => p.op.id)
  expect(by('gps')).toEqual(['OP010239', 'OP010240', 'OP010246', 'OP010263', 'OP010283', 'OP010306', 'OP010308'])
  for (const p of list) {
    const s = p.labels.suggestion!
    expect(s.level).toBe(s.why === 'history' ? 'medium' : 'high')
    if (s.why === 'gps') expect(s.meters! <= 500 && s.minutes === 11, p.op.id).toBe(true)
  }
  const of = (id: string) => byId.get(id)!.labels.suggestion
  expect(by('ruled-out')).toEqual(['OP010261', 'OP010304'])
  expect(of('OP010261')).toMatchObject({ vehicleId: 'V121', others: [{ vehicleId: 'V118', why: 'fuel' }] })
  expect(of('OP010304')).toMatchObject({ vehicleId: 'V147', others: [{ vehicleId: 'V136', why: 'shift' }] })
  expect(by('history')).toEqual(['OP010319'])
  expect(of('OP010319')).toMatchObject({ vehicleId: 'V173', uses: 3, elsewhere: { cardId: 'C170', purchaseId: 'OP010322' } })
  // It's only a suggestion: all of them still wait for a person.
  expect(list.every((p) => p.state === 'review' && p.settled.vehicleId === null)).toBe(true)
})

test('without a request, a receipt that was badly read never chooses the vehicle by itself', () => {
  const look = lookup(read(filesIn(SAMPLE_DIR)).dataset)
  const { op } = byId.get('OP010239')!
  const label = (plate: string, confidence: number | null, request: typeof op.request = null) =>
    labelOperations([{ ...op, request, receipt: { ...op.receipt!, plate, confidence } }], look, new Positions([])).get(op.id)!
  // The plate of a real vehicle, of another card
  const plate = look.vehicles.get('V101')!.plate
  expect(label(plate, 0.31)).toMatchObject({ vehicle: 'doubt', vehicleReasons: ['unclear-receipt'], vehicleId: null })
  for (const clear of [0.86, 1, null]) expect(label(plate, clear)).toMatchObject({ vehicle: 'confirmed', vehicleId: 'V101' })
  expect(label('', 0.31).vehicleReasons).toEqual(['no-request'])
})

test('with a request that says the same, a receipt that was badly read is still ready', () => {
  const badly = purchases.filter((p) => (p.op.receipt?.confidence ?? 1) < 0.6)
  expect(badly.map((p) => [p.op.id, p.state])).toEqual([['OP010001', 'ready'], ['OP010131', 'ready'], ['OP010322', 'ready']])
})

test('without a request, the app says which vehicles the card could be used with', () => {
  const options = purchases.filter((p) => p.labels.vehicleReasons.includes('no-request')).map((p) => p.labels.candidates.length)
  expect(count(options.map(String))).toEqual({ 1: 6, 2: 4 })
})
