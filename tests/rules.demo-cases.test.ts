import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { offeredDrivers } from '../src/components/people'
import { buildModel } from '../src/data/model'
import { CASES, findDemoCases } from '../src/rules/demo-cases'
import { submitRequest } from '../src/rules/new-request'
import { fleetsWithRules, rulesOf } from '../src/rules/overview'
import { filesIn, read, SAMPLE_DIR } from './helpers'

const second = new URL('./fixtures/second-data/', import.meta.url)
const models = {
  sample: buildModel(read(filesIn(SAMPLE_DIR)).dataset),
  second: buildModel(read(readdirSync(second).map((name) => ({ name, text: readFileSync(new URL(name, second), 'utf8') }))).dataset),
}

test('the example has one request to try for each answer', () => {
  expect(findDemoCases(models.sample).map((c) => c.code)).toEqual([...CASES])
})

test('with any data, each suggested request gets the answer it announces', () => {
  for (const model of Object.values(models)) {
    const cases = findDemoCases(model)
    expect(cases.length).toBeGreaterThan(0)
    for (const { code, form } of cases) {
      const { outcome, findings } = submitRequest(model, form, [], {}).decision
      if (code === 'approved') expect(outcome).not.toBe('rejected')
      else expect(findings.filter((f) => f.action === 'reject').map((f) => f.code)).toEqual([code])
    }
  }
})

test('each of the drivers offered has requests of their own to try', () => {
  const people = offeredDrivers(models.sample)
  expect(people.map((p) => p.name)).toEqual(['Ana Esteves', 'Ana Gomes', 'Ana Nunes'])
  for (const { id } of people) {
    const cases = findDemoCases(models.sample, id)
    expect(cases.map((c) => c.code)).toEqual([...CASES])
    expect(cases.filter((c) => c.form.driverId === id).map((c) => c.code)).toEqual(['approved', 'tank-liters', 'blocked-site'])
  }
  expect(offeredDrivers(models.second).length).toBeGreaterThan(0)
})

test('the rules screen shows the values each fleet has in the files', () => {
  const { sample } = models
  expect(fleetsWithRules(sample).map((f) => f.id)).toEqual(['F01', 'F02', 'F03', 'F04', 'F05'])
  const high = fleetsWithRules(sample).map((f) => rulesOf(sample, f.id).find((r) => r.code === 'high-amount'))
  expect(high.map((r) => r?.value)).toEqual([2900, 560, 2900, 560, 2900])
  expect(high.every((r) => r?.action === 'warn')).toBe(true)
  for (const f of fleetsWithRules(sample))
    expect(rulesOf(sample, f.id).find((r) => r.code === 'fillups-per-day')).toMatchObject({ value: 2, action: 'reject' })
})
