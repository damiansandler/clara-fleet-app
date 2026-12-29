import { useMemo } from 'react'
import { useApp } from '@/app-state'
import { drivers } from '@/rules/new-request'

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export interface Person {
  id: string
  name: string
  /** Vehicles they can use, with their plates */
  about: string
  /** Plate and fleet, to tell apart two people with the same name */
  short: string
  search: string
}

/** The drivers in the loaded data. */
export function usePeople(): Person[] {
  const { model } = useApp()
  return useMemo(
    () =>
      drivers(model).map((d) => {
        const vehicles = [...new Set(d.options.map((o) => o.vehicleId))].map((id) => model.look.vehicles.get(id)!)
        const cards = d.options.map((o) => model.look.cards.get(o.cardId)?.fleetId)
        const fleets = model.data.fleets.filter((f) => cards.includes(f.id)).map((f) => f.name)
        const about = vehicles.map((v) => `${v.model} · ${v.plate}`).join(' / ')
        const short = [vehicles.map((v) => v.plate).join(' / '), ...fleets].join(' · ')
        return { id: d.id, name: d.name, about, short, search: plain(`${d.name} ${about} ${short}`) }
      }),
    [model],
  )
}

export const matches = (person: Person, search: string) => person.search.includes(plain(search.trim()))
