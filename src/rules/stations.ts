import type { Model, Purchase } from '../data/model'
import { round2 } from '../data/operations'
import type { Site } from '../data/types'
import { policiesOn } from './policies'
import { priceOn, type StationPrice } from './prices'

export type PriceState = 'agreed' | 'expired' | 'none'

export const priceState = (p: StationPrice | null): PriceState => (p?.agreed != null ? 'agreed' : p?.expiredOn ? 'expired' : 'none')

export const fuelsOf = (site: Site) => [...new Set(site.prices.map((p) => p.fuel))]

/** The fleets that don't let their drivers use a station. */
export const blockedBy = (model: Model, siteId: string, day: string) =>
  model.data.fleets.filter((f) => policiesOn(model.data.policies, f.id, 'blocked_site', day).some((p) => p.value === siteId))

/** What was charged above the negotiated price, in all the purchases given. */
export function overcharged(purchases: Purchase[]): { count: number; amount: number } {
  const list = purchases.flatMap((p) => p.overcharge ?? [])
  return { count: list.length, amount: round2(list.reduce((s, o) => s + o.amount, 0)) }
}

/** A price that was already agreed and starts later. */
export const upcoming = (site: Site, fuel: string, day: string) =>
  site.prices.find((p) => p.fuel === fuel && p.agreed != null && !!p.agreedFrom && p.agreedFrom.slice(0, 10) > day) ?? null

export interface ComparedPrice {
  list: number | null
  /** What is paid today for each liter: the negotiated price or, without one, the list price */
  pays: number | null
  state: PriceState
  /** Until when the negotiated price holds, or when the last one ended */
  until: string | null
  /** What a liter costs less than the list price. Null when the list price is paid. */
  saving: number | null
  /** Next to the other stations of its city: a vehicle can't go to another one for a cheaper liter */
  place: 'cheapest' | 'dearest' | 'middle' | 'same' | 'only' | null
  /** How much more it costs than the cheapest one */
  extra: number
}

/** What each station charges for a fuel, next to the others of its city. */
export function comparePrices(sites: Site[], fuel: string, day: string): Map<string, ComparedPrice> {
  const priced = sites.flatMap((site) => {
    const p = priceOn(site, fuel, day)
    return p ? [{ site, p, pays: p.agreed ?? p.list }] : []
  })
  return new Map(
    priced.map(({ site, p, pays }) => {
      const near = priced.flatMap((x) => (x.site.city === site.city && x.pays != null ? [x.pays] : []))
      const [low, high] = [Math.min(...near), Math.max(...near)]
      const place =
        pays == null ? null : near.length === 1 ? 'only' : low === high ? 'same' : pays === low ? 'cheapest' : pays === high ? 'dearest' : 'middle'
      const saving = p.agreed != null && p.list != null && p.list > p.agreed ? round2(p.list - p.agreed) : null
      return [site.id, { list: p.list, pays, state: priceState(p), until: p.agreedUntil ?? p.expiredOn, saving, place, extra: pays == null ? 0 : round2(pays - low) }]
    }),
  )
}
