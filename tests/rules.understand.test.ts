import { expect, test } from 'vitest'
import { buildModel } from '../src/data/model'
import { parseNumber } from '../src/lib/format'
import { stationsFor } from '../src/rules/new-request'
import { heardFuel, understand } from '../src/rules/understand'
import { filesIn, read, SAMPLE_DIR } from './helpers'

const model = buildModel(read(filesIn(SAMPLE_DIR)).dataset)
const { near, rest } = stationsFor(model, 'C109', 'diesel_s10')
const hear = (text: string, language = 'es') =>
  understand(text, { uses: 'diesel_s10', near, rest, tankLiters: 480, lastOdometer: 241811, read: (x) => parseNumber(x, language) })

test('a message in each language says the same request', () => {
  const all = { liters: 240, odometer: 242300, siteId: 'S011', unsure: false, amount: null, fuel: null, wrongFuel: null }
  expect(hear('Voy a cargar 240 litros en Posto Ipê Campinas. El odómetro marca 242.300.')).toEqual(all)
  expect(hear('I need 240 liters at Posto Ipe Campinas, the odometer reads 242,300', 'en')).toEqual(all)
  expect(hear('Preciso de 240 litros no posto Ipê, hodômetro 242300 km', 'pt-BR')).toEqual(all)
  expect(hear('ipe 240l 242300km')).toEqual(all)
})

test('decimals, amounts and other orders are understood', () => {
  expect(hear('odómetro: 242.300, R$ 1.488,50, litros 240,5')).toMatchObject({ liters: 240.5, amount: 1488.5, odometer: 242300 })
  expect(hear('240 litros, son 1488 reales')).toMatchObject({ liters: 240, amount: 1488, odometer: null })
  expect(hear('tanque lleno en Aroeira')).toMatchObject({ liters: 480, siteId: 'S013' })
  expect(hear('cargo 240 litros y voy 242300')).toMatchObject({ liters: 240, odometer: 242300 })
})

test('what is not said, or is not clear, stays empty', () => {
  expect(hear('Hola, necesito combustible')).toEqual({ liters: null, amount: null, odometer: null, siteId: null, unsure: false, fuel: null, wrongFuel: null })
  // Four stations are in that city.
  expect(hear('100 litros en Campinas')).toMatchObject({ siteId: null, unsure: true })
  // A plate, a card, the kind of fuel and the time are not liters.
  expect(hear('RBN9E63, tarjeta C109, diésel S10, a las 14')).toMatchObject({ liters: null, amount: null, odometer: null })
  expect(hear('100 litros en el posto de siempre')).toMatchObject({ siteId: null, unsure: false })
})

test('a station of another city needs its whole name', () => {
  expect(hear('50 litros en Posto Cedro Joinville')).toMatchObject({ siteId: 'S032', unsure: false })
  expect(hear('50 litros en Posto Cedro')).toMatchObject({ siteId: 'S012' })
})

test('the fuel is understood when the vehicle takes it, and noticed when it does not', () => {
  const said = (text: string, uses = 'flex') => heardFuel(text, uses)
  expect(said('40 litros de etanol')).toEqual({ fuel: 'ethanol', wrongFuel: null })
  expect(said('40 litros de álcool')).toEqual({ fuel: 'ethanol', wrongFuel: null })
  expect(said('Nafta, 40 litros')).toEqual({ fuel: 'gasoline', wrongFuel: null })
  expect(said('at the gas station, 40 liters')).toEqual({ fuel: null, wrongFuel: null })
  expect(said('gasolina o etanol, lo que haya')).toEqual({ fuel: null, wrongFuel: null })
  expect(said('40 litros de diésel')).toEqual({ fuel: null, wrongFuel: 'diesel' })
  expect(said('diésel S10', 'diesel_s10')).toEqual({ fuel: 'diesel_s10', wrongFuel: null })
  expect(said('etanol', 'diesel_s10')).toEqual({ fuel: null, wrongFuel: 'ethanol' })
})
