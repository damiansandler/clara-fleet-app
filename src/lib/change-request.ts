import type { TFunction } from 'i18next'
import type { Unknown, UnknownKind } from '@/data/unknown'
import { number } from './format'

/** Where each thing would have to be added. */
const WHERE: Record<UnknownKind, string[]> = {
  rule: ['src/rules/policies.ts', 'src/rules/decide.ts', 'src/rules/overview.ts', 'src/screens/admin/Rules.tsx'],
  action: ['src/rules/policies.ts', 'src/rules/decide.ts', 'src/screens/admin/Rules.tsx'],
  event: ['src/data/read-files.ts', 'src/data/operations.ts', 'src/metrics/spending.ts'],
  currency: ['src/data/read-files.ts', 'src/metrics/spending.ts', 'src/closing/entries.ts', 'src/lib/format.ts'],
  amounts: ['src/data/read-files.ts', 'src/rules/decide.ts', 'src/lib/format.ts'],
  'vehicle-status': ['src/data/unknown.ts', 'src/rules/decide.ts', 'src/metrics/spending.ts', 'src/screens/admin'],
  'card-status': ['src/data/unknown.ts', 'src/rules/decide.ts', 'src/screens/admin'],
  shift: ['src/data/unknown.ts', 'src/rules/assignments.ts'],
  'site-type': ['src/data/unknown.ts', 'src/rules/stations.ts', 'src/metrics/tanks.ts'],
  column: ['src/data/read-files.ts', 'src/data/types.ts'],
  file: ['src/data/read-files.ts', 'src/data/types.ts'],
}

/** Beyond it, the request would be too long to read. The rest is counted. */
const MOST = 20

/** The request for a change, ready to paste: what came, what the app does today, what to ask first and how to check it. */
export function changeRequest(t: TFunction, items: Unknown[]): string {
  const text = (key: string, values?: object) => t(`request.${key}`, { ...values })
  const things = items.slice(0, MOST).map((x, i) =>
    [
      `${i + 1}. ${t(`unknown.${x.kind}.label`)}: ${x.name}`,
      x.kind !== 'file' && `   ${text('where', { file: x.file, count: x.count, n: number(x.count) })}`,
      x.sample && `   ${text('sample')}: ${x.sample}`,
      `   ${text('today')}: ${t(`unknown.${x.kind}.effect`)}`,
      `   ${text('code')}: ${WHERE[x.kind].join(', ')}`,
    ].filter(Boolean).join('\n'),
  )
  const points = (key: string) => (t(`request.${key}`, { returnObjects: true }) as string[]).map((p) => `- ${p}`).join('\n')
  return [
    text('title'),
    text('intro'),
    ...things,
    ...(items.length > MOST ? [text('more', { count: items.length - MOST, n: number(items.length - MOST) })] : []),
    `${text('firstTitle')}\n${points('first')}`,
    `${text('howTitle')}\n${points('how')}`,
    `${text('doneTitle')}\n${points('done')}`,
  ].join('\n\n')
}
