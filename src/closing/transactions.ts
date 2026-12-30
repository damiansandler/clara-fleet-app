import Papa from 'papaparse'
import type { Model } from '../data/model'
import { dayOf, netCharge } from '../data/operations'
import { inPeriod, type Period } from '../metrics/spending'
import { canPay, type Stage, stageOf } from '../rules/exception'
import type { NewRequest } from '../rules/new-request'
import { unpaid } from '../rules/payment'
import { notesOf } from './pending'

export const COLUMNS = [
  'day', 'hour', 'id', 'plate', 'vehicle', 'driver', 'card', 'station', 'city', 'fuel', 'liters', 'odometer', 'amount',
  'charged', 'decision', 'papers', 'fleet', 'costCenter', 'invoice',
] as const
export type Column = (typeof COLUMNS)[number]
export const NUMBERS: Column[] = ['liters', 'odometer', 'amount', 'charged']

export interface Transaction {
  at: string
  fleetId: string
  id: string
  /** False if it was rejected: nobody could pay with it */
  paid: boolean
  plate: string
  vehicle: string
  driver: string
  card: string
  station: string
  city: string
  fuel: string
  liters: number | null
  odometer: number | null
  amount: number
  charged: number | null
  decision: Stage | 'void'
  /** What is wrong with the papers or the vehicle, or how they are if nothing is */
  papers: string[] | 'match' | 'solved' | 'none'
  fleet: string
  costCenter: string
  invoice: string
}

/** One per purchase, also the ones with problems and the requests that were rejected. The newest goes first. */
export function transactions(model: Model, requests: NewRequest[], period: Period, fleetId = ''): Transaction[] {
  const { vehicles, sites, cards } = model.look
  const fleets = new Map(model.data.fleets.map((f) => [f.id, f]))
  const drivers = new Map(model.data.assignments.map((a) => [a.driverId, a.driverName]))
  const names = (x: { vehicleId: string | null; siteId: string; fleetId: string; driverId?: string }) => ({
    plate: (x.vehicleId && vehicles.get(x.vehicleId)?.plate) || '',
    vehicle: (x.vehicleId && vehicles.get(x.vehicleId)?.model) || '',
    driver: x.driverId ? (drivers.get(x.driverId) ?? x.driverId) : '',
    station: sites.get(x.siteId)?.name ?? x.siteId,
    city: sites.get(x.siteId)?.city ?? '',
    fleet: fleets.get(x.fleetId)?.name ?? x.fleetId,
    costCenter: fleets.get(x.fleetId)?.costCenter ?? '',
    fleetId: x.fleetId,
  })
  const asked = unpaid(requests).map((r): Transaction => ({
    ...names({ ...r, fleetId: cards.get(r.cardId)?.fleetId ?? '' }),
    at: r.at, id: r.id, paid: canPay(r), card: r.cardId, fuel: r.fuel, liters: r.liters, odometer: r.odometer,
    amount: r.amount, charged: null, decision: stageOf(r), papers: canPay(r) ? ['no-charge'] : 'none', invoice: '',
  }))
  const bought = model.purchases.map((p): Transaction => {
    const { op } = p
    const rejected = op.authorization?.approved === false
    const notes = notesOf(p)
    return {
      ...names({ vehicleId: p.settled.vehicleId, siteId: op.siteId, fleetId: op.fleetId, driverId: op.request?.driverId }),
      at: op.at, id: op.id, paid: !rejected, card: op.cardId, fuel: op.request?.fuel ?? '',
      liters: op.receipt?.liters ?? op.request?.liters ?? null, odometer: op.request?.odometer ?? null,
      amount: p.amount, charged: netCharge(op),
      decision: rejected ? 'rejected' : p.state === 'void' ? 'void' : (p.stage ?? 'approved'),
      papers: rejected || p.state === 'void' ? 'none' : notes.length ? notes : p.settled.answers.length ? 'solved' : 'match',
      invoice: op.invoice?.fiscalKey || op.receipt?.fiscalKey || '',
    }
  })
  return [...asked, ...bought]
    .filter((x) => (!fleetId || x.fleetId === fleetId) && inPeriod(x.at, period))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
}

/** The words of the file, in the language of the screen */
export interface Words {
  column: (c: Column) => string
  id: (id: string) => string
  fuel: (code: string) => string
  decision: (d: Transaction['decision']) => string
  papers: (p: Transaction['papers']) => string
}

export const cellsOf = (x: Transaction, words: Words): Record<Column, string | number | null> => ({
  day: dayOf(x.at), hour: x.at.slice(11, 16), id: words.id(x.id), plate: x.plate, vehicle: x.vehicle, driver: x.driver,
  card: x.card, station: x.station, city: x.city, fuel: x.fuel && words.fuel(x.fuel), liters: x.liters, odometer: x.odometer,
  amount: x.amount, charged: x.charged, decision: words.decision(x.decision), papers: words.papers(x.papers), fleet: x.fleet,
  costCenter: x.costCenter, invoice: x.invoice,
})

export function transactionsCsv(list: Transaction[], words: Words): string {
  // Text that a spreadsheet would run as a formula is neutralized. Numbers are not text of the files.
  const safe = (v: string | number | null) => (typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : (v ?? ''))
  const rows = list.map((x) => {
    const cells = cellsOf(x, words)
    return COLUMNS.map((c) => safe(cells[c]))
  })
  return Papa.unparse([COLUMNS.map(words.column), ...rows], { newline: '\r\n' })
}
