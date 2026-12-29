import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react'
import { buildModel, type Model } from './data/model'
import { readFiles } from './data/read-files'
import { loadSample } from './data/sample'
import { emptyWork, load, replaceAll, saveWork, type Work } from './data/storage'
import type { Dataset } from './data/types'
import type { Period } from './metrics/spending'
import { type NewRequest, type RequestForm, submitRequest } from './rules/new-request'

/** What the Admin has chosen to look at. It survives going into a purchase and back. */
export interface View {
  period: Period
  /** Fleet of the Summary. The list has its own, so a pending purchase never goes missing. */
  summaryFleet: string
  fleetId: string
  state: 'all' | 'review' | 'waiting' | 'ready'
  reason: string
}

interface AppState {
  model: Model
  isSample: boolean
  /** False when the browser doesn't let the app save */
  persistent: boolean
  work: Work
  view: View
  setView: (change: Partial<View>) => void
  send: (form: RequestForm) => NewRequest
  setLimit: (cardId: string, limit: number) => void
  resetLimits: (cardIds: string[]) => void
  /** Null goes back to the example */
  replaceData: (dataset: Dataset | null) => Promise<void>
}

const Context = createContext<AppState | null>(null)

export function useApp() {
  const state = useContext(Context)
  if (!state) throw new Error('useApp outside AppProvider')
  return state
}

const firstView = (model: Model): View => ({ period: model.period, summaryFleet: '', fleetId: '', state: 'all', reason: '' })

async function sample(): Promise<Dataset> {
  const result = readFiles(await loadSample())
  if (!result.ok) throw new Error(JSON.stringify(result.problems))
  return result.dataset
}

interface Loaded {
  model: Model
  isSample: boolean
}

export function AppProvider(props: { children: ReactNode; loading: ReactNode; failed: (retry: () => void) => ReactNode }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [work, setWork] = useState<Work>(emptyWork)
  const [persistent, setPersistent] = useState(true)
  const [view, setViewState] = useState<View | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let current = true
    const start = async () => {
      const saved = await load()
      const model = buildModel(saved.dataset ?? (await sample()))
      if (!current) return
      setLoaded({ model, isSample: !saved.dataset })
      setWork(saved.work)
      setPersistent(saved.persistent)
      setViewState(firstView(model))
    }
    start().catch(() => current && setFailed(true))
    return () => {
      current = false
    }
  }, [attempt])

  const state = useMemo<AppState | null>(() => {
    if (!loaded || !view) return null
    const { model } = loaded
    const update = (next: Work) => {
      setWork(next)
      if (persistent) saveWork(next).catch(() => setPersistent(false))
    }
    return {
      ...loaded,
      persistent,
      work,
      view,
      setView: (change) => setViewState((v) => ({ ...v!, ...change })),
      send: (form) => {
        const request = submitRequest(model, form, work.requests, work.limits)
        update({ ...work, requests: [...work.requests, request] })
        return request
      },
      setLimit: (cardId, limit) => {
        const limits = { ...work.limits, [cardId]: limit }
        // Back to the original value: it no longer counts as a change.
        if (model.look.cards.get(cardId)?.limit === limit) delete limits[cardId]
        update({ ...work, limits })
      },
      resetLimits: (cardIds) =>
        update({
          ...work,
          limits: Object.fromEntries(Object.entries(work.limits).filter(([id]) => !cardIds.includes(id))),
        }),
      replaceData: async (dataset) => {
        const next = buildModel(dataset ?? (await sample()))
        if (persistent) await replaceAll(dataset).catch(() => setPersistent(false))
        setLoaded({ model: next, isSample: !dataset })
        setWork(emptyWork())
        setViewState(firstView(next))
      },
    }
  }, [loaded, view, work, persistent])

  if (failed) {
    return props.failed(() => {
      setFailed(false)
      setAttempt((n) => n + 1)
    })
  }
  if (!state) return props.loading
  return <Context value={state}>{props.children}</Context>
}
