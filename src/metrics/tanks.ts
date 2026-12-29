import { dayOf, round2, time } from '../data/operations'
import type { Dataset } from '../data/types'
import { numericRule } from '../rules/policies'

export interface Tank {
  siteId: string
  name: string
  city: string
  fleetId: string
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
}

/** The company's own tanks, up to their last measurement. Without a measurement there is nothing to compare. */
export function tanks(data: Dataset): Tank[] {
  return data.sites
    .filter((s) => s.type === 'tank')
    .flatMap((site) => {
      const events = data.events.filter((e) => e.siteId === site.id && e.type.startsWith('tank_'))
      const reading = events
        .filter((e) => e.type === 'tank_reading')
        .sort((a, b) => time(a.occurredAt) - time(b.occurredAt))
        .at(-1)
      if (!reading || site.openingLiters == null) return []
      const total = (type: string) =>
        round2(
          events
            .filter((e) => e.type === type && time(e.occurredAt) <= time(reading.occurredAt))
            .reduce((s, e) => s + (e.data.liters as number), 0),
        )
      const [got, gave] = [total('tank_receipt'), total('tank_dispense')]
      const measured = reading.data.liters as number
      const expected = round2(site.openingLiters + got - gave)
      const missing = round2(expected - measured)
      const rule = numericRule(data.policies, reading.fleetId, 'tank_tolerance_liters', dayOf(reading.occurredAt))
      return [
        {
          siteId: site.id,
          name: site.name,
          city: site.city,
          fleetId: reading.fleetId,
          had: site.openingLiters,
          in: got,
          out: gave,
          expected,
          measured,
          readingAt: reading.occurredAt,
          missing,
          tolerance: rule?.value ?? null,
          problem: !!rule && Math.abs(missing) > rule.value,
        },
      ]
    })
}
