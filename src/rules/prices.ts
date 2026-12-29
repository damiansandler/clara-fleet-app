import { type Operation, dayOf, round2 } from '../data/operations'
import type { Site } from '../data/types'

export interface StationPrice {
  list: number | null
  /** Negotiated price in force that day */
  agreed: number | null
  agreedUntil: string | null
  /** The last negotiated price that already ended, if there is none in force */
  expiredOn: string | null
}

export function priceOn(site: Site, fuel: string, day: string): StationPrice | null {
  const rows = site.prices.filter((p) => p.fuel === fuel)
  if (!rows.length) return null
  const current = rows.find(
    (p) =>
      p.agreed != null &&
      (!p.agreedFrom || p.agreedFrom.slice(0, 10) <= day) &&
      (!p.agreedTo || day <= p.agreedTo.slice(0, 10)),
  )
  const expired = rows
    .filter((p) => p.agreed != null && p.agreedTo && p.agreedTo.slice(0, 10) < day)
    .map((p) => p.agreedTo!.slice(0, 10))
    .sort()
    .at(-1)
  return {
    list: (current ?? rows[0]).list,
    agreed: current?.agreed ?? null,
    agreedUntil: current?.agreedTo?.slice(0, 10) ?? null,
    expiredOn: current ? null : (expired ?? null),
  }
}

/** What was charged above the negotiated price. It's only known once the receipt arrives. */
export function overcharge(op: Operation, site: Site | undefined, fuel: string) {
  if (!op.receipt || !site) return null
  const agreed = priceOn(site, fuel, dayOf(op.at))?.agreed
  if (agreed == null) return null
  let extra = 0
  let paid = 0
  for (const item of fuelItems(op)) {
    paid = item.amount / item.liters
    // Half a cent of margin: the unit price comes from dividing rounded amounts.
    if (paid - agreed > 0.005) extra += (paid - agreed) * item.liters
  }
  return extra > 0 ? { amount: round2(extra), paid: round2(paid), agreed } : null
}

export const fuelItems = (op: Operation) =>
  (op.receipt?.items ?? []).flatMap((i) =>
    i.liters && (!i.category || i.category === 'fuel') ? [{ ...i, liters: i.liters }] : [],
  )

/** The fuel on the receipt line, by its name. If the name isn't recognized, the declared one. */
export function fuelOf(itemName: string, declared: string): string {
  const name = itemName.toLowerCase()
  if (name.includes('diesel') || name.includes('diésel')) return declared.startsWith('diesel') ? declared : 'diesel_s10'
  if (name.includes('gasolin')) return 'gasoline'
  if (name.includes('etanol') || name.includes('ethanol')) return 'ethanol'
  return declared
}
