import { dayOf, time } from '../data/operations'
import type { Card, Dataset, Site, Vehicle } from '../data/types'
import { isValidAt } from './assignments'
import { takes } from './fuels'
import { type Action, actionOf, numericRule, policiesOn } from './policies'

/**
 * Decides one fuel purchase with what was known at that moment.
 * It returns codes and values. The words are in src/i18n.
 */

export type FindingCode =
  | 'card-limit'
  | 'blocked-site'
  | 'fillups-per-day'
  | 'tank-liters'
  | 'category'
  | 'card-blocked'
  | 'vehicle-retired'
  | 'distance'
  | 'hours-between'
  | 'high-amount'
  | 'efficiency'
  | 'fuel'
  | 'assignment'
  | 'odometer'
  | 'no-request'
  | 'late-request'

export interface Finding {
  code: FindingCode
  action: Action
  /** What was found, and the limit it was compared with, as they were that day */
  value?: number
  limit?: number
  /** Second number of the rule, when it has one */
  extra?: number
  /** A date, name or type that explains the case */
  text?: string
}

export interface Decision {
  /** Reasons to reject, first; then alerts */
  findings: Finding[]
  outcome: 'approved' | 'approved-with-alert' | 'rejected'
}

export interface Ask {
  at: string
  cardId: string
  siteId: string
  amount: number
  /** Null when no request had arrived yet */
  request: {
    vehicleId: string
    driverId: string
    liters: number
    fuel: string
    odometer: number | null
    category: string
  } | null
  late?: boolean
}

/** An earlier fuel purchase of the vehicle that was already known. */
export interface Previous {
  at: string
  odometer: number | null
  cancelled: boolean
}

export interface Position {
  at: string
  lat: number
  lon: number
}

export interface Facts {
  /** Card limits the Admin changed */
  limits: Record<string, number>
  /** Earlier purchases of the vehicle known at that moment, from oldest to newest */
  previous: Previous[]
  position: Position | null
}

export interface Lookup {
  data: Dataset
  cards: Map<string, Card>
  vehicles: Map<string, Vehicle>
  sites: Map<string, Site>
}

export const lookup = (data: Dataset): Lookup => ({
  data,
  cards: new Map(data.cards.map((c) => [c.id, c])),
  vehicles: new Map(data.vehicles.map((v) => [v.id, v])),
  sites: new Map(data.sites.map((s) => [s.id, s])),
})

export const isRetiredOn = (v: Vehicle, day: string) =>
  v.retiredOn ? v.retiredOn.slice(0, 10) <= day : v.status === 'retired'

export const isCardBlockedAt = (c: Card, at: string) =>
  c.status !== '' && c.status !== 'active' && (!c.blockedAt || time(c.blockedAt) <= time(at))

export function decide(look: Lookup, ask: Ask, facts: Facts): Decision {
  const { data } = look
  const day = dayOf(ask.at)
  const card = look.cards.get(ask.cardId)
  const site = look.sites.get(ask.siteId)
  const fleetId = card?.fleetId ?? ''
  const rule = (name: string) => numericRule(data.policies, fleetId, name, day)
  const found: Finding[] = []

  // The card, the amount and the station: always checked, with or without a request.
  if (card) {
    const limit = facts.limits[card.id] ?? card.limit
    if (limit != null && ask.amount > limit) {
      found.push({ code: 'card-limit', action: 'reject', value: ask.amount, limit })
    }
    if (isCardBlockedAt(card, ask.at)) {
      found.push({ code: 'card-blocked', action: 'reject', text: card.blockedAt ?? undefined })
    }
  }
  const blocked = policiesOn(data.policies, fleetId, 'blocked_site', day).find((p) => p.value === ask.siteId)
  if (blocked) found.push({ code: 'blocked-site', action: actionOf(blocked), text: site?.name ?? ask.siteId })
  const high = rule('manager_approval_above_brl')
  if (high && ask.amount > high.value) {
    found.push({ code: 'high-amount', action: high.action, value: ask.amount, limit: high.value })
  }

  if (ask.request) checkVehicle(look, ask, ask.request, facts, fleetId, found)
  else found.push({ code: ask.late ? 'late-request' : 'no-request', action: 'warn' })

  found.sort((a, b) => Number(b.action === 'reject') - Number(a.action === 'reject'))
  const outcome = !found.length ? 'approved' : found[0].action === 'reject' ? 'rejected' : 'approved-with-alert'
  return { findings: found, outcome }
}

function checkVehicle(
  look: Lookup,
  ask: Ask,
  request: NonNullable<Ask['request']>,
  facts: Facts,
  fleetId: string,
  found: Finding[],
) {
  const { data } = look
  const day = dayOf(ask.at)
  const card = look.cards.get(ask.cardId)
  const vehicle = look.vehicles.get(request.vehicleId)
  const site = look.sites.get(ask.siteId)
  const rule = (name: string) => numericRule(data.policies, fleetId, name, day)

  if (card?.allowedCategories.length && request.category && !card.allowedCategories.includes(request.category)) {
    found.push({ code: 'category', action: 'reject', text: request.category })
  }
  if (vehicle && isRetiredOn(vehicle, day)) {
    found.push({ code: 'vehicle-retired', action: 'reject', text: vehicle.retiredOn ?? undefined })
  }

  const tank = rule('max_liters_pct_of_tank')
  if (tank && vehicle?.tankLiters != null && request.liters > (vehicle.tankLiters * tank.value) / 100) {
    found.push({
      code: 'tank-liters',
      action: tank.action,
      value: request.liters,
      limit: vehicle.tankLiters,
      extra: tank.value,
    })
  }

  const live = facts.previous.filter((p) => !p.cancelled)
  const perDay = rule('max_fillups_per_day')
  const today = live.filter((p) => dayOf(p.at) === day).length
  if (perDay && today + 1 > perDay.value) {
    found.push({ code: 'fillups-per-day', action: perDay.action, value: today, limit: perDay.value })
  }
  const last = live.at(-1)
  const gap = rule('min_hours_between_fillups')
  if (gap && last) {
    const hours = (time(ask.at) - time(last.at)) / 36e5
    if (hours < gap.value) {
      found.push({ code: 'hours-between', action: gap.action, value: hours, limit: gap.value })
    }
  }

  const reach = rule('max_station_distance_km')
  const age = rule('max_signal_age_min')
  if (reach && facts.position && site?.lat != null && site.lon != null) {
    const minutes = (time(ask.at) - time(facts.position.at)) / 6e4
    const km = distanceKm(facts.position.lat, facts.position.lon, site.lat, site.lon)
    if (minutes <= (age?.value ?? Infinity) && km > reach.value) {
      found.push({ code: 'distance', action: reach.action, value: km, limit: reach.value, extra: minutes })
    }
  }

  if (vehicle?.fuel && request.fuel && !takes(vehicle.fuel, request.fuel)) {
    found.push({ code: 'fuel', action: 'warn', text: request.fuel })
  }
  const assigned = data.assignments.some(
    (a) =>
      a.cardId === ask.cardId &&
      a.vehicleId === request.vehicleId &&
      a.driverId === request.driverId &&
      isValidAt(a, ask.at),
  )
  if (!assigned) found.push({ code: 'assignment', action: 'warn' })

  const before = facts.previous.findLast((p) => p.odometer != null)?.odometer
  if (before != null && request.odometer != null) {
    if (request.odometer < before) {
      found.push({ code: 'odometer', action: 'warn', value: request.odometer, limit: before })
    } else if (vehicle?.expectedKmPerL && request.liters > 0) {
      const pct = ((request.odometer - before) / request.liters / vehicle.expectedKmPerL) * 100
      const min = rule('km_per_l_min_pct')
      const max = rule('km_per_l_max_pct')
      const broken = min && pct < min.value ? min : max && pct > max.value ? max : null
      if (broken) found.push({ code: 'efficiency', action: broken.action, value: pct, limit: broken.value })
    }
  }
}

export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const rad = Math.PI / 180
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(a))
}
