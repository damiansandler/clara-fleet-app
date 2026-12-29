import { FILE_NAMES, type NamedText } from './read-files'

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

/** Reads the files a person chose. Spreadsheets often save in Windows encoding instead of UTF-8. */
export function readChosen(files: File[]): Promise<NamedText[]> {
  const wanted = files.filter((f) => FILE_NAMES.includes(f.name.toLowerCase()))
  // The closest to the chosen folder wins, in case a subfolder has a copy.
  const depth = (f: File) => f.webkitRelativePath.split('/').length
  wanted.sort((a, b) => depth(a) - depth(b))
  return Promise.all(
    wanted.map(async (f) => {
      const bytes = await f.arrayBuffer()
      try {
        return { name: f.name, text: new TextDecoder('utf-8', { fatal: true }).decode(bytes) }
      } catch {
        return { name: f.name, text: new TextDecoder('windows-1252').decode(bytes) }
      }
    }),
  )
}
