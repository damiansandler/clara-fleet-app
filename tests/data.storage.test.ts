import 'fake-indexeddb/auto'
import { expect, test } from 'vitest'
import { emptyWork, load, replaceAll, saveWork } from '../src/data/storage'
import { filesIn, read, SAMPLE_DIR } from './helpers'

test('replacing the data deletes the requests and the limits that were changed', async () => {
  expect(await load()).toEqual({ dataset: null, work: emptyWork(), persistent: true })

  await saveWork({ ...emptyWork(), limits: { C1: 2000 } })
  expect((await load()).work.limits).toEqual({ C1: 2000 })

  const { dataset } = read(filesIn(SAMPLE_DIR))
  await replaceAll(dataset)
  expect(await load()).toEqual({ dataset, work: emptyWork(), persistent: true })

  await replaceAll(null)
  expect((await load()).dataset).toBeNull()
})
