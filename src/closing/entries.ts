import Papa from 'papaparse'
import type { Model, Purchase } from '../data/model'
import { dayOf, round2 } from '../data/operations'
import { inPeriod, type Period } from '../metrics/spending'

/** Sample accounts: the files don't bring a chart of accounts. */
export const ACCOUNTS = {
  fuel: '5.1.01',
  shop: '5.1.02',
  'no-invoice': '5.1.03',
  claim: '1.1.05',
  driver: '1.1.06',
  credit: '2.1.01',
} as const
export type Account = keyof typeof ACCOUNTS

export interface EntryLine {
  day: string
  purchaseId: string
  account: Account
  /** Positive is a debit, negative is a credit. The lines of a purchase add up to zero. */
  amount: number
  /** The line comes from an adjustment and not from the charge */
  adjustment: boolean
  legalEntity: string
  costCenter: string
  plate: string
  /** Company of the vehicle, when it isn't the one of the card */
  vehicleEntity: string
  invoiceKey: string
}

/** The lines of one purchase. Empty unless it's ready: nothing unresolved is ever exported. */
export function entriesOf(model: Model, p: Purchase): EntryLine[] {
  const { op, labels, settled } = p
  if (settled.state !== 'ready' || !op.clearing) return []
  const fleet = model.data.fleets.find((f) => f.id === op.fleetId)
  const vehicle = settled.vehicleId ? model.look.vehicles.get(settled.vehicleId) : undefined
  const vehicleEntity = model.data.fleets.find((f) => f.id === vehicle?.fleetId)?.legalEntity ?? ''
  const line = (account: Account, amount: number, adjustment = false): EntryLine => ({
    day: dayOf(op.at),
    purchaseId: op.id,
    account,
    amount: round2(amount),
    adjustment,
    legalEntity: fleet?.legalEntity ?? '',
    costCenter: fleet?.costCenter ?? '',
    plate: vehicle?.plate ?? settled.vehicleId ?? '',
    vehicleEntity: vehicleEntity === fleet?.legalEntity ? '' : vehicleEntity,
    invoiceKey: op.invoice?.fiscalKey || op.receipt?.fiscalKey || '',
  })
  const answer = (question: string) => {
    const found = settled.answers.find((r) => r.question === question)
    return found && 'choice' in found ? found.choice : null
  }
  const amountAnswer = answer('amount')
  const difference = amountAnswer ? settled.difference : 0
  const shop = labels.shopAmount

  return [
    line('fuel', op.clearing.amount - difference - shop),
    ...(shop ? [line(answer('shop') === 'driver' ? 'driver' : 'shop', shop)] : []),
    ...(difference ? [line(amountAnswer === 'claim' ? 'claim' : 'no-invoice', difference)] : []),
    line('credit', -op.clearing.amount),
    ...op.adjustments.flatMap((a) => [line('fuel', a.amount, true), line('credit', -a.amount, true)]),
  ]
}

/** What goes in the next file: what is ready and wasn't exported yet. */
export const entries = (model: Model, period: Period): EntryLine[] =>
  model.purchases.filter((p) => p.state === 'ready' && inPeriod(p.op.at, period)).flatMap((p) => entriesOf(model, p))

/** The file, with the column and account names given. Amounts use a dot, like the files of the case. */
export function entriesCsv(lines: EntryLine[], words: { columns: string[]; account: (l: EntryLine) => string; id?: (id: string) => string }): string {
  const rows = lines.map((l) => [
    l.day, l.legalEntity, l.costCenter, words.id?.(l.purchaseId) ?? l.purchaseId, l.plate, ACCOUNTS[l.account], words.account(l),
    l.amount.toFixed(2), l.invoiceKey, l.vehicleEntity,
  ])
  // Text that a spreadsheet would run as a formula is neutralized. Amounts are not text of the files.
  const safe = (v: string, i: number) => (i !== 7 && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v)
  return Papa.unparse([words.columns, ...rows.map((r) => r.map(safe))], { newline: '\r\n' })
}
