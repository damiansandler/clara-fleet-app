import { readFileSync } from 'node:fs'
import { crc32, deflateRawSync } from 'node:zlib'
import { expect, test } from 'vitest'
import { FILE_NAMES, readFiles } from '../src/data/read-files'
import { openChosen } from '../src/data/sample'
import { SAMPLE_DIR } from './helpers'

interface Inside {
  path: string
  data: Uint8Array
  stored?: boolean
  locked?: boolean
  /** What the zip says the file measures, if it lies */
  says?: number
}

/** A zip like the ones a computer makes, to be able to break it. */
function zip(inside: Inside[]): Uint8Array<ArrayBuffer> {
  const parts: Buffer[] = []
  const index: Buffer[] = []
  let at = 0
  for (const { path, data, stored, locked, says } of inside) {
    const name = Buffer.from(path)
    const packed = stored ? Buffer.from(data) : deflateRawSync(data)
    const head = Buffer.alloc(30)
    head.writeUInt32LE(0x04034b50, 0)
    head.writeUInt16LE(name.length, 26)
    const entry = Buffer.alloc(46)
    entry.writeUInt32LE(0x02014b50, 0)
    entry.writeUInt16LE(locked ? 1 : 0, 8)
    entry.writeUInt16LE(stored ? 0 : 8, 10)
    entry.writeUInt32LE(crc32(data), 16)
    entry.writeUInt32LE(packed.length, 20)
    entry.writeUInt32LE(says ?? data.length, 24)
    entry.writeUInt16LE(name.length, 28)
    entry.writeUInt32LE(at, 42)
    parts.push(head, name, packed)
    index.push(entry, name)
    at += 30 + name.length + packed.length
  }
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(inside.length, 10)
  end.writeUInt32LE(at, 16)
  return new Uint8Array(Buffer.concat([...parts, ...index, end]))
}

const sample = (folder = ''): Inside[] => FILE_NAMES.map((name) => ({ path: folder + name, data: readFileSync(new URL(name, SAMPLE_DIR)) }))
const open = (bytes: Uint8Array<ArrayBuffer>, name = 'data.zip') => openChosen([new File([bytes], name)])
const text = (s: string) => new TextEncoder().encode(s)
const loose = () => openChosen(sample().map((f) => new File([new Uint8Array(f.data)], f.path)))

test('a zip gives the same as the files on their own, inside a folder or not, compressed or not', async () => {
  const { files } = await loose()
  expect(files).toHaveLength(8)
  const byName = (list: typeof files) => Object.fromEntries(list.map((f) => [f.name, f.text]))
  for (const inside of [sample(), sample('1-vacio/'), sample('a\\b\\'), sample().map((f) => ({ ...f, stored: true }))]) {
    expect(byName((await open(zip(inside))).files)).toEqual(byName(files))
  }
})

test('what a Mac adds is ignored, and another data file is named', async () => {
  const mac = [...sample('data/').map((f) => ({ path: `__MACOSX/data/._${f.path.slice(5)}`, data: text('x') })), { path: 'data/.DS_Store', data: text('x') }]
  const { files, names } = await open(zip([{ path: 'data/', data: text('') }, ...mac, ...sample('data/'), { path: 'data/invoices.csv', data: text('a') }]))
  expect(readFiles(files).ok).toBe(true)
  expect(names.toSorted()).toEqual([...FILE_NAMES, 'invoices.csv'].toSorted())
})

test('a copy in a folder further down does not count, and two sets side by side are not mixed', async () => {
  const old = sample('data/old/').map((f) => ({ ...f, data: text('old') }))
  expect(readFiles((await open(zip([...old, ...sample('data/')]))).files).ok).toBe(true)
  await expect(open(zip([...sample('one/'), ...sample('two/')]))).rejects.toMatchObject({ problem: 'zip-two' })
  const two = [new File([zip(sample())], 'a.zip'), new File([zip(sample())], 'b.zip')]
  await expect(openChosen(two)).rejects.toMatchObject({ problem: 'zip-two' })
})

test('a zip without the files says which ones are missing', async () => {
  const { files } = await open(zip([...sample().slice(1), { path: 'photo.png', data: text('x') }]))
  expect(readFiles(files)).toMatchObject({ ok: false, problems: [{ kind: 'missing-file', file: FILE_NAMES[0] }] })
})

test('a damaged zip is never read by halves', async () => {
  const good = zip(sample())
  const wrong = new Uint8Array(good)
  wrong[200] ^= 0xff
  const damaged = { problem: 'zip-damaged' }
  await expect(open(good.slice(0, good.length / 2))).rejects.toMatchObject(damaged)
  await expect(open(wrong)).rejects.toMatchObject(damaged)
  await expect(open(text('not a zip'))).rejects.toMatchObject(damaged)
  await expect(open(new Uint8Array(0))).rejects.toMatchObject(damaged)
  // It opens into more than it says
  await expect(open(zip(sample().map((f) => ({ ...f, says: 10 }))))).rejects.toMatchObject(damaged)
})

test('one with a password, too big or in another format says so', async () => {
  await expect(open(zip(sample().map((f) => ({ ...f, locked: true }))))).rejects.toMatchObject({ problem: 'zip-locked' })
  await expect(open(zip(sample().map((f) => ({ ...f, says: 0xf0000000 }))))).rejects.toMatchObject({ problem: 'zip-big' })
  await expect(open(text('Rar!'), 'data.rar')).rejects.toMatchObject({ problem: 'zip-other' })
})
