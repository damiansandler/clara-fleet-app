import type { TFunction } from 'i18next'
import type { Unknown, UnknownKind } from '@/data/unknown'
import { number } from './format'

/** Where each thing would have to be added. */
const WHERE: Record<UnknownKind, string[]> = {
  rule: ['src/rules/policies.ts', 'src/rules/decide.ts', 'src/rules/overview.ts', 'src/screens/admin/Rules.tsx'],
  action: ['src/rules/policies.ts', 'src/rules/decide.ts', 'src/screens/admin/Rules.tsx'],
  event: ['src/data/read-files.ts', 'src/data/operations.ts', 'src/metrics/spending.ts', 'src/metrics/costs.ts'],
  currency: ['src/data/read-files.ts', 'src/metrics/spending.ts', 'src/metrics/costs.ts', 'src/closing/entries.ts', 'src/lib/format.ts'],
  amounts: ['src/data/read-files.ts', 'src/rules/decide.ts', 'src/lib/format.ts'],
  'vehicle-status': ['src/data/unknown.ts', 'src/rules/decide.ts', 'src/metrics/spending.ts', 'src/screens/admin'],
  'card-status': ['src/data/unknown.ts', 'src/rules/decide.ts', 'src/screens/admin'],
  shift: ['src/data/unknown.ts', 'src/rules/assignments.ts'],
  'site-type': ['src/data/unknown.ts', 'src/rules/stations.ts', 'src/metrics/tanks.ts'],
  column: ['src/data/read-files.ts', 'src/data/types.ts'],
  file: ['src/data/read-files.ts', 'src/data/types.ts'],
}

/** Beyond it, the request would be too long to read. The rest is counted. */
const NAMES = 10
const SAMPLES = 3

/** What comes from a file goes as a quote. It can't close it and pass for part of the request. */
const quoted = (text: string) => text.replace(/`/g, "'").replace(/\s+/g, ' ')

/** The request for a change, ready to paste: what came, what the app does today, what to ask first and how to check it. */
export function changeRequest(t: TFunction, items: Unknown[]): string {
  const text = (key: string, values?: object) => t(`request.${key}`, { ...values })
  const points = (key: string) => t(`request.${key}`, { returnObjects: true }) as string[]
  const groups = new Map<string, Unknown[]>()
  for (const x of items) {
    const key = x.kind === 'file' ? 'file' : `${x.kind} ${x.file}`
    groups.set(key, [...(groups.get(key) ?? []), x])
  }
  const things = [...groups.values()].map((group, i) => {
    const [{ kind, file }] = group
    const names = group.slice(0, NAMES).map((x) => `\`${quoted(x.name)}\`${kind === 'file' ? '' : ` (${number(x.count)})`}`)
    const rest = group.length - names.length
    const samples = group.slice(0, SAMPLES).flatMap((x) => (x.sample ? [`${quoted(x.name)}: ${quoted(x.sample)}`] : []))
    return [
      `### ${i + 1}. ${t(`unknown.${kind}.label`)}`,
      `- ${text(kind === 'file' ? 'names' : 'counted')}: ${names.join(', ')}${rest > 0 ? ` ${text('more', { n: number(rest) })}` : ''}`,
      ...(kind === 'file' ? [] : [`- ${text('where')}: \`${file}\``]),
      `- ${text('today')}: ${t(`unknown.${kind}.effect`)}`,
      `- ${text('code')}: ${WHERE[kind].map((w) => `\`${w}\``).join(', ')}`,
      ...(samples.length ? [`- ${text('samples')}:`, '', '```text', ...samples, '```'] : []),
    ].join('\n')
  })
  return [
    `# ${text('title')}`,
    text('intro'),
    `## ${text('whatTitle')}`,
    text('quoted'),
    ...things,
    `## ${text('firstTitle')}\n\n${points('first').map((p, i) => `${i + 1}. ${p}`).join('\n')}`,
    `## ${text('howTitle')}\n\n${points('how').map((p) => `- ${p}`).join('\n')}`,
    `## ${text('doneTitle')}\n\n${points('done').map((p) => `- ${p}`).join('\n')}`,
  ].join('\n\n')
}
