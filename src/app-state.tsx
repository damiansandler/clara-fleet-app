import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react'
import { type Answer, invoiceTakenBy, type Question, withoutResolution, withResolution } from './closing/resolve'
import { buildModel, type Model, withWork } from './data/model'
import { readFiles } from './data/read-files'
import { loadSample } from './data/sample'
import { emptyWork, load, replaceAll, saveWork, type Work } from './data/storage'
import type { Dataset } from './data/types'
import type { Period } from './metrics/spending'
import { changeSites, changeValues } from './rules/changes'
import { answerException, askException, type Reason } from './rules/exception'
import { type NewRequest, type RequestForm, submitRequest } from './rules/new-request'

/** What the Admin has chosen to look at. It survives going into a purchase and back. */
export interface View {
  period: Period
  /** Fleet of the Summary. The list has its own, so a pending purchase never goes missing. */
  summaryFleet: string
  fleetId: string
  state: 'all' | 'review' | 'documents' | 'charge' | 'ready'
  reason: string
}

interface AppState {
  /** The data with what the Admin did on top */
  model: Model
  /** The data as it came in the files */
  original: Model
  isSample: boolean
  /** False when the browser doesn't let the app save */
  persistent: boolean
  work: Work
  view: View
  setView: (change: Partial<View>) => void
  send: (form: RequestForm) => NewRequest
  setLimit: (cardId: string, limit: number) => void
  resetLimits: (cardIds: string[]) => void
  /** New values for some rules, in the fleets given */
  setRules: (fleetIds: string[], values: Record<string, number>) => void
  /** Blocks (true) or allows (false) stations, in the fleets given */
  setStations: (fleetIds: string[], blocked: Record<string, boolean>) => void
  resolve: (purchaseId: string, answer: Answer, reason: Reason) => void
  reopen: (purchaseId: string, question: Question) => void
  setReviewed: (purchaseId: string, reviewed: boolean) => void
  /** The Admin asks the driver for the receipt of a purchase */
  askReceipt: (purchaseId: string) => void
  /** The driver asks for an authorization */
  ask: (requestId: string, reason: Reason) => void
  /** The Admin authorizes it, or doesn't, for that request only */
  answer: (requestId: string, granted: boolean, reason: Reason) => void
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

  const model = useMemo(
    () => loaded && withWork(loaded.model, work.resolutions, work.rules),
    [loaded, work.resolutions, work.rules],
  )

  const state = useMemo<AppState | null>(() => {
    if (!loaded || !view || !model) return null
    const original = loaded.model
    const today = original.closing.slice(0, 10)
    const update = (next: Work) => {
      setWork(next)
      if (persistent) saveWork(next).catch(() => setPersistent(false))
    }
    const change = (requestId: string, how: (r: NewRequest) => NewRequest) =>
      update({ ...work, requests: work.requests.map((r) => (r.id === requestId ? how(r) : r)) })
    const files = original.data.policies
    return {
      model,
      original,
      isSample: loaded.isSample,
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
      setRules: (fleetIds, values) =>
        update({ ...work, rules: changeValues(work.rules, files, today, fleetIds, values) }),
      setStations: (fleetIds, blocked) =>
        update({ ...work, rules: changeSites(work.rules, files, today, fleetIds, blocked) }),
      resolve: (purchaseId, answer, reason) => {
        const { labels } = original.byId.get(purchaseId)!
        // An invoice is confirmed in one purchase only.
        const mine = answer.question === 'repeated-invoice' && answer.choice === 'mine'
        if (mine && invoiceTakenBy(labels, work.resolutions)) return
        const before = answer.question === 'vehicle' ? labels.vehicleReasons : labels.papersReasons
        const next = { ...answer, purchaseId, reason, at: original.closing, before }
        update({ ...work, resolutions: withResolution(work.resolutions, next) })
      },
      reopen: (purchaseId, question) =>
        update({ ...work, resolutions: withoutResolution(work.resolutions, purchaseId, question) }),
      setReviewed: (purchaseId, reviewed) =>
        update({
          ...work,
          reviewed: [...work.reviewed.filter((id) => id !== purchaseId), ...(reviewed ? [purchaseId] : [])],
        }),
      askReceipt: (purchaseId) =>
        update({ ...work, receiptAsks: [...work.receiptAsks.filter((id) => id !== purchaseId), purchaseId] }),
      ask: (requestId, reason) => change(requestId, (r) => askException(r, reason, original.closing)),
      answer: (requestId, granted, reason) =>
        change(requestId, (r) => answerException(r, granted, reason, original.closing)),
      replaceData: async (dataset) => {
        const next = buildModel(dataset ?? (await sample()))
        if (persistent) await replaceAll(dataset).catch(() => setPersistent(false))
        setLoaded({ model: next, isSample: !dataset })
        setWork(emptyWork())
        setViewState(firstView(next))
      },
    }
  }, [loaded, model, view, work, persistent])

  if (failed) {
    return props.failed(() => {
      setFailed(false)
      setAttempt((n) => n + 1)
    })
  }
  if (!state) return props.loading
  return <Context value={state}>{props.children}</Context>
}
