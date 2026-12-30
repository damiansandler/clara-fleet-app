/** Shapes of the uploaded files, once read. Times are kept as the ISO text that came in the file. */

export interface Fleet {
  id: string
  name: string
  legalEntity: string
  /** Where its expenses are booked */
  costCenter: string
}

export interface Vehicle {
  id: string
  fleetId: string
  plate: string
  model: string
  fuel: string
  tankLiters: number | null
  expectedKmPerL: number | null
  openingOdometer: number | null
  status: string
  /** First day out of service */
  retiredOn: string | null
}

export interface Card {
  id: string
  fleetId: string
  status: string
  blockedAt: string | null
  limit: number | null
  allowedCategories: string[]
  /** physical or virtual, if the file says so */
  form?: string
  /** The last digits of the card, if the file brings them */
  last4?: string
}

export interface Assignment {
  id: string
  cardId: string
  vehicleId: string
  driverId: string
  driverName: string
  shift: string
  validFrom: string
  validTo: string | null
}

export interface FuelPrice {
  fuel: string
  list: number | null
  agreed: number | null
  agreedFrom: string | null
  agreedTo: string | null
}

export interface Site {
  id: string
  name: string
  type: string
  city: string
  lat: number | null
  lon: number | null
  /** For the company's own tanks: what was in them when the data starts */
  openingLiters: number | null
  /** What fits in it, when the files say so */
  capacityLiters?: number | null
  prices: FuelPrice[]
}

export interface Policy {
  id: string
  fleetId: string
  rule: string
  value: string
  action: string
  validFrom: string
  validTo: string | null
}

export interface FleetEvent {
  id: string
  source: string
  type: string
  operationId: string
  fleetId: string
  vehicleId: string
  driverId: string
  cardId: string
  siteId: string
  occurredAt: string
  availableAt: string
  data: Record<string, unknown>
}

export interface Dataset {
  fleets: Fleet[]
  vehicles: Vehicle[]
  cards: Card[]
  assignments: Assignment[]
  sites: Site[]
  policies: Policy[]
  events: FleetEvent[]
}
