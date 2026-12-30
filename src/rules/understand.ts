import type { Site } from '../data/types'
import { takes } from './fuels'

/** What a message or a voice note says about a fill-up. Null is what it didn't say. */
export interface Heard {
  liters: number | null
  amount: number | null
  odometer: number | null
  siteId: string | null
  /** It named a station, and it could be more than one */
  unsure: boolean
  /** The fuel it named, if the vehicle takes it */
  fuel: string | null
  /** The fuel it named, if the vehicle doesn't take it */
  wrongFuel: string | null
}

/** What the message says, before looking for the station: each fuel is sold in different ones. */
export type HeardFuel = Pick<Heard, 'fuel' | 'wrongFuel'>

export interface Known {
  /** The fuel of the vehicle, as it comes in the files. A flex one takes two. */
  uses: string
  /** Stations that sell the fuel. The ones the driver usually goes to win when a name fits several. */
  near: Site[]
  rest: Site[]
  tankLiters: number | null
  /** The last odometer known, to recognize a number nobody said what it was */
  lastOdometer: number | null
  /** Reads a number as the language in use writes it */
  read: (text: string) => number | null
}

const LITERS = /^\s*(?:l|lts?|litros?|liters?|litres?)(?![\p{L}])/iu
const MONEY = /^\s*(?:reais|real|reales|brl)(?![\p{L}])/iu
const KM = /^\s*(?:kms?|kil[oó]metros?|quil[oô]metros?|kilomet(?:er|re)s?)(?![\p{L}])/iu
const LITERS_BEFORE = /(?:litros?|liters?|litres?)\s*:?\s*$/iu
const MONEY_BEFORE = /(?:r\$|importe|valor|amount)\s*:?\s*$/iu
/** "The odometer reads", with a few words between */
const KM_BEFORE = /(?:h?od[oó]metro|hod[oô]metro|odometer|km)(?:\s+(?!litros?|liters?)\p{L}+){0,3}\s*:?\s*$/iu
const FULL = /tanque (?:lleno|cheio)|(?:llenar|encher|completar) (?:el |o )?tanque|full tank|fill (?:it |the tank )?up/iu
// Not part of a word: the 9 of a plate or the 10 of "S10" isn't an amount.
const NUMBER = /(?<![\p{L}\d.,])\d+(?:[.,]\d+)*(?=\s|$|[.,;:!?)]|l|k|r)/giu

/** How people call each one. In a gas station, "gas" is not the fuel. */
const FUELS: [string, RegExp][] = [
  ['gasoline', /(?<!\p{L})(?:gasolina|gasoline|nafta|gas(?!\s+station))(?!\p{L})/iu],
  ['ethanol', /(?<!\p{L})(?:etanol|ethanol|alcohol|[aá]lcool)(?!\p{L})/iu],
  ['diesel', /(?<!\p{L})di[eé]sel(?!\p{L})/iu],
]

/** With two fuels in the same message, it isn't clear which one: the driver chooses. */
export function heardFuel(text: string, uses: string): HeardFuel {
  const said = FUELS.filter(([, names]) => names.test(text)).map(([fuel]) => fuel)
  if (said.length !== 1) return { fuel: null, wrongFuel: null }
  const [fuel] = said
  // There are several kinds of diesel, and nobody says which one.
  if (fuel === 'diesel' && uses.startsWith('diesel')) return { fuel: uses, wrongFuel: null }
  // Without the fuel of the vehicle in the files, there is nothing to compare with.
  return takes(uses, fuel) ? { fuel, wrongFuel: null } : { fuel: null, wrongFuel: uses ? fuel : null }
}

/** Letters only, without accents: a voice note doesn't write them the same way */
const words = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2)

/**
 * Turns what the driver wrote or said into a request to confirm. It works with word lists, without a service and without guessing:
 * what isn't clear stays empty for the driver to complete.
 */
export function understand(text: string, known: Known): Heard {
  const heard: Heard = { liters: null, amount: null, odometer: null, ...station(text, known), ...heardFuel(text, known.uses) }
  const loose: number[] = []
  for (const m of text.matchAll(NUMBER)) {
    const [before, after] = [text.slice(Math.max(0, m.index - 40), m.index), text.slice(m.index + m[0].length)]
    // The thousands of an odometer can be written either way.
    const whole = /^\d{1,3}([.,]\d{3})+$/.test(m[0]) ? Number(m[0].replace(/[.,]/g, '')) : null
    const value = known.read(m[0])
    if (!value) continue
    if (heard.liters == null && LITERS.test(after)) heard.liters = value
    else if (heard.odometer == null && KM.test(after)) heard.odometer = whole ?? value
    else if (heard.amount == null && (MONEY.test(after) || MONEY_BEFORE.test(before))) heard.amount = value
    else if (heard.odometer == null && KM_BEFORE.test(before)) heard.odometer = whole ?? value
    else if (heard.liters == null && LITERS_BEFORE.test(before)) heard.liters = value
    else loose.push(whole ?? value)
  }
  if (heard.liters == null && FULL.test(text)) heard.liters = known.tankLiters
  // A number on its own is the odometer only if it looks like the last one.
  const last = known.lastOdometer
  if (heard.odometer == null && last && last > 1000) heard.odometer = loose.find((n) => n >= last * 0.8 && n <= last * 1.2) ?? null
  return heard
}

function station(text: string, { near, rest }: Known): Pick<Heard, 'siteId' | 'unsure'> {
  const all = [...near, ...rest]
  const said = new Set(words(text))
  const names = new Map(all.map((s) => [s.id, words(s.name)]))
  const uses = new Map<string, number>()
  for (const list of names.values()) for (const w of new Set(list)) uses.set(w, (uses.get(w) ?? 0) + 1)
  // "Posto" is in every name: it says nothing about which one.
  const telling = (s: Site) => names.get(s.id)!.filter((w) => all.length < 2 || uses.get(w)! < all.length)
  const score = (s: Site) => {
    const list = telling(s)
    const city = new Set(words(s.city))
    const hits = list.filter((w) => said.has(w))
    return { all: list.length > 0 && hits.length === list.length, brand: hits.some((w) => !city.has(w)), city: hits.length > 0 }
  }
  for (const test of ['all', 'brand', 'city'] as const) {
    const found = all.filter((s) => score(s)[test])
    if (!found.length) continue
    const close = found.filter((s) => near.includes(s))
    const one = close.length === 1 ? close[0] : found.length === 1 ? found[0] : null
    return { siteId: one?.id ?? null, unsure: !one }
  }
  return { siteId: null, unsure: false }
}
