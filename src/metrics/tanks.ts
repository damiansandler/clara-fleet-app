import { dayOf, round2, time } from '../data/operations'
import type { Dataset, FleetEvent, Site } from '../data/types'
import { numericRule } from '../rules/policies'

export type TankMove = 'tank_receipt' | 'tank_dispense' | 'tank_reading'

/** What the Admin writes down about a tank: fuel that came in or went out, or a measurement. */
export interface TankNote {
  id: string
  siteId: string
  kind: TankMove
  at: string
  liters: number
  /** Who took it, when it went out */
  vehicleId: string
  /** It happened after everything in the files: the clock of the demo doesn't move */
  now: boolean
}

export interface Tank {
  siteId: string
  name: string
  city: string
  fleetId: string
  /** Null when the files don't bring it */
  capacity: number | null
  had: number
  in: number
  out: number
  /** What should be left */
  expected: number
  measured: number
  readingAt: string
  /** Expected minus measured: positive means liters are missing */
  missing: number
  tolerance: number | null
  problem: boolean
  /** What came in and went out after the measurement, and what should be there with that */
  later: number
  current: number
}

/** A tank nobody has measured yet: there is nothing to compare. */
export type Unmeasured = Omit<Tank, 'measured' | 'readingAt' | 'missing'> & { measured: null; readingAt: null; missing: null }

const PREFIX = 'app-tank-'
/** Written down in the demo, not in the files */
export const isNote = (e: FleetEvent) => e.id.startsWith(PREFIX)
const orderOf = (e: FleetEvent) => (typeof e.data.order === 'number' ? e.data.order : 0)
/** By date. What was written down as "now" goes after what the files have at that moment, in the order it was written. */
const byTime = (a: FleetEvent, b: FleetEvent) => time(a.occurredAt) - time(b.occurredAt) || orderOf(a) - orderOf(b)

/** The data with what the Admin wrote down as more movements of the tanks. */
export function withTankNotes(data: Dataset, notes: TankNote[]): Dataset {
  if (!notes.length) return data
  const events = notes.map((n, i): FleetEvent => ({
    id: n.id, source: 'admin', type: n.kind, operationId: '', fleetId: tankFleet(data, n.siteId), vehicleId: n.vehicleId, driverId: '',
    cardId: '', siteId: n.siteId, occurredAt: n.at, availableAt: n.at, data: { liters: n.liters, order: n.now ? i + 1 : 0 },
  }))
  return { ...data, events: [...data.events, ...events] }
}

export const nextNote = (notes: TankNote[]) => `${PREFIX}${Math.max(0, ...notes.map((n) => Number(n.id.slice(PREFIX.length)) || 0)) + 1}`

/** The fleet that uses it, as its movements say */
export const tankFleet = (data: Dataset, siteId: string) =>
  data.events.find((e) => e.siteId === siteId && e.type.startsWith('tank_') && e.fleetId)?.fleetId ?? ''

/** Everything that happened in the tanks, the newest first. */
export const tankMoves = (data: Dataset, siteId = '') =>
  data.events.filter((e) => e.type.startsWith('tank_') && (!siteId || e.siteId === siteId)).sort(byTime).reverse()

function count(data: Dataset, site: Site): Tank | Unmeasured | null {
  if (site.openingLiters == null) return null
  const events = tankMoves(data, site.id).reverse()
  const reading = events.findLast((e) => e.type === 'tank_reading')
  const until = (e: FleetEvent) => !reading || byTime(e, reading) <= 0
  const total = (type: TankMove, test: (e: FleetEvent) => boolean) =>
    round2(events.filter((e) => e.type === type && test(e)).reduce((s, e) => s + (e.data.liters as number), 0))
  const [got, gave] = [total('tank_receipt', until), total('tank_dispense', until)]
  const expected = round2(site.openingLiters + got - gave)
  const fleetId = reading?.fleetId || tankFleet(data, site.id)
  const base = { siteId: site.id, name: site.name, city: site.city, fleetId, capacity: site.capacityLiters ?? null, had: site.openingLiters, in: got, out: gave, expected }
  if (!reading) return { ...base, measured: null, readingAt: null, missing: null, tolerance: null, problem: false, later: 0, current: expected }
  const measured = reading.data.liters as number
  const missing = round2(expected - measured)
  const rule = numericRule(data.policies, fleetId, 'tank_tolerance_liters', dayOf(reading.occurredAt))
  const after = (e: FleetEvent) => !until(e)
  const later = round2(total('tank_receipt', after) - total('tank_dispense', after))
  return {
    ...base, measured, readingAt: reading.occurredAt, missing, tolerance: rule?.value ?? null,
    problem: !!rule && Math.abs(missing) > rule.value, later, current: round2(measured + later),
  }
}

/** The company's own tanks. Without what they had at the start there is no count to make. */
export const allTanks = (data: Dataset): (Tank | Unmeasured)[] =>
  data.sites.filter((s) => s.type === 'tank').flatMap((s) => count(data, s) ?? [])

/** Those with a measurement, up to the last one. */
export const tanks = (data: Dataset): Tank[] => allTanks(data).filter((x): x is Tank => x.measured != null)
