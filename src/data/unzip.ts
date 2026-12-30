import { baseName, FILE_NAMES } from './read-files'

/** Why a zip can't be used. `damaged`: cut short, or its content isn't what it says. */
export type ZipProblem = 'zip-damaged' | 'zip-locked' | 'zip-big' | 'zip-two' | 'zip-other'

export class ZipError extends Error {
  problem: ZipProblem
  constructor(problem: ZipProblem) {
    super(problem)
    this.problem = problem
  }
}

/** The files of a year with thousands of fill-ups are around 40 MB. A small zip can be made to open into thousands of times its size. */
const MOST_BYTES = 300 * 1024 * 1024

interface Entry {
  path: string
  locked: boolean
  method: number
  crc: number
  packed: number
  size: number
  at: number
}

/** The eight files, wherever they are in the zip, and the names of the rest. Only what the app looks for is opened. */
export async function unzip(zip: Blob): Promise<{ files: File[]; names: string[] }> {
  if (zip.size > MOST_BYTES) throw new ZipError('zip-big')
  const bytes = new Uint8Array(await zip.arrayBuffer())
  // A Mac adds a hidden copy of each file, with its own data and not the ones of the file.
  const entries = list(bytes).filter((e) => !e.path.endsWith('/') && !e.path.split(/[\\/]/).some((part) => part.startsWith('.') || part === '__MACOSX'))

  const wanted = FILE_NAMES.flatMap((name) => {
    const same = entries.filter((e) => baseName(e.path) === name)
    const depth = Math.min(...same.map((e) => folderOf(e.path).length))
    // The closest to the top wins, and the plain name wins over "fleets (1).csv".
    const near = same.filter((e) => folderOf(e.path).length === depth)
    if (new Set(near.map((e) => folderOf(e.path).join('/'))).size > 1) throw new ZipError('zip-two')
    return near.find((e) => e.path.toLowerCase().endsWith(name)) ?? near[0] ?? []
  })
  if (wanted.some((e) => e.locked)) throw new ZipError('zip-locked')
  if (wanted.reduce((sum, e) => sum + e.size, 0) > MOST_BYTES) throw new ZipError('zip-big')
  return {
    files: await Promise.all(wanted.map(async (e) => new File([await open(bytes, e)], baseName(e.path)))),
    names: entries.map((e) => baseName(e.path)),
  }
}

const folderOf = (path: string) => path.split(/[\\/]/).slice(0, -1)

/** The list at the end of the zip: what it has and where. */
function list(bytes: Uint8Array): Entry[] {
  const view = new DataView(bytes.buffer)
  let end = bytes.length - 22
  const last = Math.max(0, end - 0xffff)
  while (end >= last && view.getUint32(end, true) !== 0x06054b50) end--
  if (end < last) throw new ZipError('zip-damaged')
  const count = view.getUint16(end + 10, true)
  let at = view.getUint32(end + 16, true)
  // Past these numbers the zip is written another way, only needed for more than 65,000 files or 4 GB.
  if (count === 0xffff || at === 0xffffffff) throw new ZipError('zip-big')
  const entries: Entry[] = []
  for (let i = 0; i < count; i++) {
    if (at + 46 > bytes.length || view.getUint32(at, true) !== 0x02014b50) throw new ZipError('zip-damaged')
    const name = view.getUint16(at + 28, true)
    entries.push({
      path: new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + name)),
      locked: (view.getUint16(at + 8, true) & 1) === 1,
      method: view.getUint16(at + 10, true),
      crc: view.getUint32(at + 16, true),
      packed: view.getUint32(at + 20, true),
      size: view.getUint32(at + 24, true),
      at: view.getUint32(at + 42, true),
    })
    at += 46 + name + view.getUint16(at + 30, true) + view.getUint16(at + 32, true)
  }
  return entries
}

/** One file, checked against the size and the sum the zip says it has: a few wrong bytes could be a wrong amount. */
async function open(bytes: Uint8Array<ArrayBuffer>, e: Entry): Promise<Uint8Array<ArrayBuffer>> {
  const view = new DataView(bytes.buffer)
  if (e.at + 30 > bytes.length || view.getUint32(e.at, true) !== 0x04034b50) throw new ZipError('zip-damaged')
  const from = e.at + 30 + view.getUint16(e.at + 26, true) + view.getUint16(e.at + 28, true)
  const packed = bytes.subarray(from, from + e.packed)
  if (packed.length !== e.packed || (e.method !== 0 && e.method !== 8)) throw new ZipError('zip-damaged')

  const whole = new Uint8Array(e.size)
  let length = 0
  try {
    const stream = new Blob([packed]).stream()
    const reader = (e.method === 8 ? stream.pipeThrough(new DecompressionStream('deflate-raw')) : stream).getReader()
    for (let piece = await reader.read(); !piece.done; piece = await reader.read()) {
      if (length + piece.value.length > e.size) {
        void reader.cancel().catch(() => {})
        throw new ZipError('zip-damaged')
      }
      whole.set(piece.value, length)
      length += piece.value.length
    }
  } catch {
    throw new ZipError('zip-damaged')
  }
  if (length !== e.size || crc32(whole) !== e.crc) throw new ZipError('zip-damaged')
  return whole
}

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c
})

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff
  for (const b of bytes) c = TABLE[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
