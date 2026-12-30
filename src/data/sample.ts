import { baseName, FILE_NAMES, type NamedText } from './read-files'
import { unzip, ZipError } from './unzip'

/** The example data. The one-file version of the app carries it inside the page. */
export function loadSample(): Promise<NamedText[]> {
  return Promise.all(
    FILE_NAMES.map(async (name) => {
      const inside = document.getElementById(`sample:${name}`)
      if (inside) return { name, text: inside.textContent ?? '' }
      const response = await fetch(`${import.meta.env.BASE_URL}sample-data/${name}`)
      if (!response.ok) throw new Error(`${name}: ${response.status}`)
      return { name, text: await response.text() }
    }),
  )
}

/** What a person chose: a zip with the files inside, or the files themselves. With the name of everything that came. */
export async function openChosen(chosen: File[]): Promise<{ files: NamedText[]; names: string[] }> {
  const zip = chosen.find((f) => /\.zip$/i.test(f.name))
  if (!zip && chosen.some((f) => /\.(rar|7z|tar|gz|tgz)$/i.test(f.name))) throw new ZipError('zip-other')
  // Two at once could be two companies, and their codes can't be mixed.
  if (zip && chosen.filter((f) => f !== zip).some((f) => /\.zip$/i.test(f.name) || FILE_NAMES.includes(baseName(f.name)))) throw new ZipError('zip-two')
  const { files, names } = zip ? await unzip(zip) : { files: chosen, names: chosen.map((f) => baseName(f.name)) }
  return { files: await readChosen(files), names }
}

/** Reads the files a person chose. Spreadsheets often save in Windows encoding instead of UTF-8. */
function readChosen(files: File[]): Promise<NamedText[]> {
  const wanted = files.filter((f) => FILE_NAMES.includes(baseName(f.name)))
  // The one with the plain name wins over "fleets (1).csv".
  const copy = (f: File) => Number(!FILE_NAMES.includes(f.name.toLowerCase()))
  wanted.sort((a, b) => copy(a) - copy(b))
  return Promise.all(
    wanted.map(async (f) => {
      const bytes = await f.arrayBuffer()
      // Two bytes at the start tell when a spreadsheet saved it as "Unicode text".
      const [a, b] = new Uint8Array(bytes)
      if (a === 0xff && b === 0xfe) return { name: f.name, text: new TextDecoder('utf-16le').decode(bytes) }
      if (a === 0xfe && b === 0xff) return { name: f.name, text: new TextDecoder('utf-16be').decode(bytes) }
      try {
        return { name: f.name, text: new TextDecoder('utf-8', { fatal: true }).decode(bytes) }
      } catch {
        return { name: f.name, text: new TextDecoder('windows-1252').decode(bytes) }
      }
    }),
  )
}
