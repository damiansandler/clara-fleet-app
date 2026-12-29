import { readFileSync } from 'node:fs'
import { FILE_NAMES, type NamedText, readFiles } from '../src/data/read-files'

export const SAMPLE_DIR = new URL('../public/sample-data/', import.meta.url)

export const filesIn = (dir: URL): NamedText[] =>
  FILE_NAMES.map((name) => ({ name, text: readFileSync(new URL(name, dir), 'utf8') }))

export function read(files: NamedText[]) {
  const result = readFiles(files)
  if (!result.ok) throw new Error(JSON.stringify(result.problems))
  return result
}
