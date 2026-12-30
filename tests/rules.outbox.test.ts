import { expect, test } from 'vitest'
import { buildModel, withWork } from '../src/data/model'
import { shift } from '../src/data/operations'
import { spending } from '../src/metrics/spending'
import { vehiclesOf } from '../src/data/model'
import { findDemoCases } from '../src/rules/demo-cases'
import { canPay } from '../src/rules/exception'
import { applyFleetChanges, noFleetChanges } from '../src/rules/fleet-changes'
import { drivers, usualStation } from '../src/rules/new-request'
import { deliver, wait } from '../src/rules/outbox'
import { phoneChecks } from '../src/rules/phone-check'
import { filesIn, read, SAMPLE_DIR } from './helpers'

const model = buildModel(read(filesIn(SAMPLE_DIR)).dataset)
const cases = findDemoCases(model)
const byCode = (code: string) => cases.find((c) => c.code === code)!
const kept = (code: string) => wait(model, [], [], {}, { form: byCode(code).form })

test('a request without signal is not decided until it is sent', () => {
  const [w] = kept('approved')
  expect(w).toMatchObject({ at: '2026-03-15T22:00:00-03:00', paid: false })
  expect(w).not.toHaveProperty('decision')
  const [sent] = deliver(model, [w], [], {})
  expect(sent).toMatchObject({ at: model.closing, offline: { id: w.id, at: w.at }, decision: { outcome: 'approved' } })
  expect(sent.paid).toBeUndefined()
  // The rules are the same ones as with signal.
  expect(deliver(model, kept('tank-liters'), [], {})[0].decision.outcome).toBe('rejected')
})

test('if the driver had already paid, it joins that payment and there is only one charge', () => {
  const list = kept('approved').map((w) => ({ ...w, paid: true }))
  const requests = deliver(model, list, [], {})
  expect(requests).toHaveLength(1)
  const [{ paid, decision }] = requests
  expect(decision.findings.map((f) => f.code)).toEqual(['late-request'])
  expect(paid!.op).toMatchObject({
    request: { at: '2026-03-15T22:00:00-03:00', availableAt: model.closing },
    authorization: { at: '2026-03-15T22:02:00-03:00' }, clearing: { deliveries: 1 },
  })
  const after = withWork(model, [], { values: {}, sites: {} }, undefined, requests)
  const total = (m: typeof model) => spending(m.data, m.purchases.map((p) => p.op), vehiclesOf(m.purchases), m.period)
  expect(total(after).charged).toBe(total(model).charged + 1)
  expect(after.byId.get(requests[0].id)!.state).toBe('ready')
})

test('without the request the network still checks the card, the amount and the station', () => {
  for (const code of ['card-limit', 'blocked-site', 'card-blocked']) {
    const [r] = deliver(model, kept(code).map((w) => ({ ...w, paid: true })), [], {})
    expect(canPay(r), code).toBe(false)
    expect(r.paid, code).toBeUndefined()
  }
})

test('several are sent in the order they were made, and a case takes the place of the one before', () => {
  const { form, earlier } = byCode('approved')
  const first = wait(model, [], [], {}, { form, test: 'approved', earlier })
  const again = wait(model, first, [], {}, { form: { ...form, liters: 10 }, test: 'approved', earlier })
  expect(again).toHaveLength(1)
  const sent = deliver(model, wait(model, again, [], {}, { form }), [], {})
  expect(sent.map((r) => [r.id, r.liters, r.test])).toEqual([['NUEVO-1', 10, 'approved'], ['NUEVO-2', form.liters, undefined]])
  // The third fill-up of the day brings the two before it.
  const third = byCode('fillups-per-day')
  const three = deliver(model, wait(model, [], sent, {}, { form: third.form, test: third.code, earlier: third.earlier }), sent, {})
  expect(three).toHaveLength(3 + third.earlier.length)
  expect(new Set(three.map((r) => r.id)).size).toBe(three.length)
  // Its name while it waited is never used twice.
  expect(wait(model, [], three, {}, { form })[0].id).not.toBe(three.at(-1)!.offline!.id)
})

test('the clock of the files keeps its time zone', () => {
  expect(shift('2026-03-15T23:59:00-03:00', 2)).toBe('2026-03-16T00:01:00-03:00')
  expect(shift('2026-03-15T00:30:00Z', -60)).toBe('2026-03-14T23:30:00Z')
  expect(shift('2026-03-15', 5)).toBe('2026-03-15')
})

test('the ethanol of a flex vehicle, asked and paid without signal, ends as one good purchase', () => {
  const files = filesIn(SAMPLE_DIR).map((f) => (f.name === 'vehicles.csv' ? { ...f, text: f.text.replaceAll(',gasoline,', ',flex,') } : f))
  const flex = buildModel(read(files).dataset)
  const driver = drivers(flex).find((d) => flex.look.vehicles.get(d.options[0].vehicleId)!.fuel === 'flex')!
  const { cardId, vehicleId } = driver.options[0]
  const site = usualStation(flex, cardId, 'ethanol')!
  const form = { cardId, vehicleId, driverId: driver.id, siteId: site.id, liters: 10, amount: 40, odometer: null, fuel: 'ethanol', channel: 'voice' as const }
  const requests = deliver(flex, wait(flex, [], [], {}, { form }).map((w) => ({ ...w, paid: true })), [], {})
  expect(requests[0]).toMatchObject({ fuel: 'ethanol', channel: 'voice' })
  const after = withWork(flex, [], { values: {}, sites: {} }, undefined, requests).byId.get(requests[0].id)!
  expect([after.state, after.labels.vehicleReasons, after.op.request?.channel]).toEqual(['ready', [], 'voice'])
})

test('without signal the phone says whether they can fill up, with the data it had, and never that it is approved', () => {
  const checks = (code: string, limits = {}) => {
    const { form, earlier } = byCode(code)
    const [w] = wait(model, [], [], limits, { form, earlier })
    return phoneChecks(model, form, w.phone!.found, w.phone!.limits)
  }
  const bad = (code: string, limits = {}) => checks(code, limits).filter((c) => c.problem).map((c) => c.id)
  expect(checks('no-signal').map((c) => c.id)).toEqual(['station', 'fuel', 'card', 'limit', 'tank'])
  expect(bad('no-signal')).toEqual([])
  // An alert for the Admin doesn't stop the driver.
  expect(bad('odometer')).toEqual([])
  const found = ['card-limit', 'blocked-site', 'fillups-per-day', 'tank-liters', 'card-blocked', 'vehicle-retired'].map((c) => bad(c))
  expect(found).toEqual([['limit'], ['station'], ['day'], ['tank'], ['card'], ['vehicle']])
  // The limit the Admin had changed before losing the signal counts.
  expect(bad('no-signal', { [byCode('no-signal').form.cardId]: 1 })).toEqual(['limit'])
})

test('a card blocked after the phone lost the signal is only known when the request arrives', () => {
  const { form } = byCode('no-signal')
  const list = wait(model, [], [], {}, { form })
  expect(list[0].phone!.found).toEqual([])
  const card = { blocked: true, reason: { code: 'other', text: '' }, at: '2026-03-15T22:30:00-03:00' } as never
  const after = buildModel(applyFleetChanges(model.data, { ...noFleetChanges(), cards: { [form.cardId]: card } }, []))
  expect(deliver(after, list, [], {})[0].decision.findings[0].code).toBe('card-blocked')
})
