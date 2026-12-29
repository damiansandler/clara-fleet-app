import { expect, test } from 'vitest'
import { emptyWork } from '../src/data/storage'
import { buildModel, type Model, withWork } from '../src/data/model'
import { changeSites, changeValues, outOfOrder, problemWith, type RuleChanges } from '../src/rules/changes'
import { admitsException, answerException, askException, stageOf } from '../src/rules/exception'
import { type NewRequest, type RequestForm, submitRequest } from '../src/rules/new-request'
import { numericRule } from '../src/rules/policies'
import { filesIn, read, SAMPLE_DIR } from './helpers'

const model = buildModel(read(filesIn(SAMPLE_DIR)).dataset)
const files = model.data.policies
const today = model.closing.slice(0, 10)
const none = emptyWork().rules
const reason = { code: 'trip' }
const codes = (r: NewRequest) => r.decision.findings.map((f) => f.code)
const changed = (rules: RuleChanges): Model => withWork(model, [], rules)
const values = (fleets: string[], next: Record<string, number>) => changeValues(none, files, today, fleets, next)

/** A tractor of F03 with a card limited to R$ 1,520 */
const form = (change: Partial<RequestForm> = {}): RequestForm => ({
  cardId: 'C143', vehicleId: 'V143', driverId: 'D143', siteId: 'S033',
  liters: 200, amount: 1234, odometer: 23400, fuel: 'diesel_s10', ...change,
})

test('with 2 purchases a day the third is rejected; with 3 it passes and the earlier decision stays', () => {
  const sent: NewRequest[] = []
  for (let i = 0; i < 3; i++) sent.push(submitRequest(model, form(), sent, {}))
  const third = structuredClone(sent[2])
  expect(codes(sent[2])).toContain('fillups-per-day')
  const next = submitRequest(changed(values(['F03'], { max_fillups_per_day: 3 })), form(), sent, {})
  expect(next.decision.outcome).not.toBe('rejected')
  expect(sent[2]).toEqual(third)
  expect(sent[2].decision.findings.find((f) => f.code === 'fillups-per-day')!.limit).toBe(2)
})

test('changing a rule does not touch the decisions of the history', () => {
  const m = changed(values(['F01', 'F02', 'F03', 'F04', 'F05'], { max_fillups_per_day: 1, max_liters_pct_of_tank: 10 }))
  expect(m.purchases.map((p) => p.review)).toEqual(model.purchases.map((p) => p.review))
})

test('a change applies to the chosen fleets only, and going back to the original value removes it', () => {
  const rules = values(['F01', 'F03'], { manager_approval_above_brl: 1000 })
  const m = changed(rules)
  const at = (fleet: string) => numericRule(m.data.policies, fleet, 'manager_approval_above_brl', today)?.value
  expect(['F01', 'F02', 'F03', 'F05'].map(at)).toEqual([1000, 560, 1000, 2900])
  expect(changeValues(rules, files, today, ['F01', 'F03'], { manager_approval_above_brl: 2900 })).toEqual(none)
})

test('the distance warning uses the new value: 14.9 km warns with 5 and passes with 20', () => {
  const far = form({ cardId: 'C102', vehicleId: 'V102', driverId: 'D102', siteId: 'S013', odometer: null })
  expect(codes(submitRequest(model, far, [], {}))).toContain('distance')
  const m = changed(values(['F01'], { max_station_distance_km: 20 }))
  expect(codes(submitRequest(m, far, [], {}))).not.toContain('distance')
})

test('allowing or blocking a station changes only that one', () => {
  const blocked = (m: Model, fleet: string) =>
    m.data.policies.filter((p) => p.fleetId === fleet && p.rule === 'blocked_site').map((p) => p.value)
  const allow = changeSites(none, files, today, ['F03'], { S034: false })
  expect(codes(submitRequest(changed(allow), form({ siteId: 'S034' }), [], {}))).not.toContain('blocked-site')
  const both = changeSites(allow, files, today, ['F01', 'F03'], { S033: true })
  expect(blocked(changed(both), 'F03')).toEqual(['S033'])
  expect(blocked(changed(both), 'F01')).toEqual([...blocked(model, 'F01'), 'S033'])
  expect(codes(submitRequest(changed(both), form(), [], {}))).toContain('blocked-site')
  expect(changeSites(allow, files, today, ['F03'], { S034: true })).toEqual(none)
})

test('impossible values are not saved', () => {
  expect(problemWith('max_station_distance_km', 0)).toBe('number')
  expect(problemWith('max_station_distance_km', null)).toBe('number')
  expect(problemWith('max_fillups_per_day', 2.5)).toBe('whole')
  expect(problemWith('max_station_distance_km', 2.5)).toBeNull()
  expect(outOfOrder(180, 170)).toBe(true)
  expect(outOfOrder(null, 170)).toBe(false)
})

test('an authorization is for that request only: the next one is rejected again', () => {
  const first = submitRequest(model, form({ siteId: 'S034' }), [], {})
  expect(admitsException(first.decision)).toBe(true)
  const asked = askException(first, reason, model.closing)
  expect(stageOf(asked)).toBe('asked')
  const granted = answerException(asked, true, reason, model.closing)
  expect(stageOf(granted)).toBe('granted')
  // The decision of the rules is still in the record.
  expect(granted.decision).toEqual(first.decision)
  expect(submitRequest(model, form({ siteId: 'S034' }), [granted], {}).decision.outcome).toBe('rejected')
  // It can't be answered twice.
  expect(answerException(granted, false, reason, model.closing)).toBe(granted)
})

test('an authorized request counts as a purchase of the day, and a denied one does not', () => {
  const first = submitRequest(model, form({ siteId: 'S034' }), [], {})
  const with_ = (granted: boolean) => submitRequest(model, form(), [answerException(first, granted, reason, model.closing)], {})
  expect(codes(with_(true))).toContain('hours-between')
  expect(codes(with_(false))).not.toContain('hours-between')
})

test('it can only be asked if every reason admits an exception', () => {
  const both = submitRequest(model, form({ siteId: 'S034', liters: 481 }), [], {})
  expect(admitsException(both.decision)).toBe(false)
  expect(stageOf(askException(both, reason, model.closing))).toBe('rejected')
  expect(stageOf(answerException(both, true, reason, model.closing))).toBe('rejected')
  expect(admitsException(submitRequest(model, form(), [], {}).decision)).toBe(false)
  const rejected = model.purchases.filter((p) => p.review.outcome === 'rejected')
  expect([rejected.length, rejected.filter((p) => admitsException(p.review)).length]).toEqual([18, 9])
})
