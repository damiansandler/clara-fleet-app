import { useMemo } from 'react'
import { useApp } from '@/app-state'
import type { Model } from '@/data/model'
import { drivers } from '@/rules/new-request'

export type User = { role: 'admin' } | { role: 'driver'; id: string }

export interface Person {
  id: string
  name: string
  /** Vehicles they can use, with their plates */
  about: string
}

export const driverPath = (id: string) => `conductor/${encodeURIComponent(id)}`

/** The demo offers a few drivers, not all of them: the first ones by name in the loaded data. */
const OFFERED = 3

export function offeredDrivers(model: Model): Person[] {
  return drivers(model)
    .slice(0, OFFERED)
    .map((d) => {
      const vehicles = [...new Set(d.options.map((o) => o.vehicleId))].map((id) => model.look.vehicles.get(id)!)
      return { id: d.id, name: d.name, about: vehicles.map((v) => `${v.model} · ${v.plate}`).join(' / ') }
    })
}

export function usePeople(): Person[] {
  const { model } = useApp()
  return useMemo(() => offeredDrivers(model), [model])
}

/** Also finds the drivers that are not offered: some cases to try belong to one of them. */
export function useDriverName(user: User) {
  const { model } = useApp()
  const id = user.role === 'driver' ? user.id : null
  return useMemo(() => drivers(model).find((d) => d.id === id)?.name, [model, id])
}
