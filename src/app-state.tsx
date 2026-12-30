import { createContext, type ReactNode, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { giveBack, withExport } from './closing/exports'
import { closingLists } from './closing/pending'
import { type Answer, type Question, withInvoiceOwner, withoutResolution, withResolution } from './closing/resolve'
import { buildModel, type Model, withWork } from './data/model'
import { readFiles } from './data/read-files'
import { loadSample } from './data/sample'
import { emptyWork, load, replaceAll, saveWork, withoutMarks, type Work } from './data/storage'
import type { Dataset } from './data/types'
import type { Period } from './metrics/spending'
import { nextNote, type TankNote } from './metrics/tanks'
import { changeSites, changeValues } from './rules/changes'
import { isCardBlockedAt, isRetiredOn } from './rules/decide'
import { describeData, measured, requestSent } from './lib/track'
import { type DemoCase, runCase } from './rules/demo-cases'
import { answerException, askException, type Reason } from './rules/exception'
import { type FleetChanges, type PriceChange, withPrice } from './rules/fleet-changes'
import { type NewRequest, type RequestForm, submitRequest } from './rules/new-request'
import { markNotices } from './rules/notices'
import { deliver, wait } from './rules/outbox'
import { type Outcome, withPayment } from './rules/payment'

/** What the Admin has chosen to look at. It survives going into a purchase and back. */
export interface View {
  period: Period
  /** Fleet of the Summary. The list has its own, so a pending purchase never goes missing. */
  summaryFleet: string
  fleetId: string
  state: 'all' | 'review' | 'documents' | 'charge' | 'ready' | 'exported'
  reason: string
}

export interface AppState {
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
  /** Its id. Without signal it stays on the phone until there is one. */
  send: (form: RequestForm) => string
  /** Makes the request of a test case, in place of the one it had */
  sendCase: (test: DemoCase, form: RequestForm) => string
  /** Takes the signal away, or brings it back and sends what was waiting */
  setSignal: (on: boolean) => void
  /** The driver paid without waiting for the signal, or didn't */
  setPaidWaiting: (id: string, paid: boolean) => void
  discardWaiting: (id: string) => void
  /** Erases every request made in the demo, and nothing else */
  forgetRequests: () => void
  setLimit: (cardId: string, limit: number) => void
  resetLimits: (cardIds: string[]) => void
  /** New values for some rules, in the fleets given */
  setRules: (fleetIds: string[], values: Record<string, number>) => void
  /** Blocks (true) or allows (false) stations, in the fleets given */
  setStations: (fleetIds: string[], blocked: Record<string, boolean>) => void
  resolve: (purchaseId: string, answer: Answer, reason: Reason) => void
  /** One answer for all the purchases that show the same invoice. Null if it's from none of them. */
  resolveInvoice: (purchaseId: string, ownerId: string | null, reason: Reason) => void
  reopen: (purchaseId: string, question: Question) => void
  /** Takes a vehicle out of service from a day on, or (null) puts it back in use */
  setRetired: (vehicleId: string, retiredOn: string | null, reason: Reason) => void
  setCardBlocked: (cardId: string, blocked: boolean, reason: Reason) => void
  /** Changes what a station sells to the company, and at what negotiated price */
  setPrice: (siteId: string, change: PriceChange) => void
  /** Back to the prices of the files */
  resetPrices: (siteId: string) => void
  /** The Admin asks the driver which vehicle it was */
  askDriver: (purchaseId: string) => void
  /** The station gave back a claimed difference, or it was marked by mistake */
  setRefunded: (purchaseId: string, refunded: boolean) => void
  setReviewed: (purchaseId: string, reviewed: boolean) => void
  /** The Admin asks the driver for the receipt of a purchase */
  askReceipt: (purchaseId: string) => void
  /** The driver asks for an authorization */
  ask: (requestId: string, reason: Reason) => void
  /** The Admin authorizes it, or doesn't, for that request only */
  answer: (requestId: string, granted: boolean, reason: Reason) => void
  /** What happens after a request is approved, or (null) it's taken back */
  simulate: (requestId: string, outcome: Outcome | null) => void
  /** The journal entries of the period were downloaded: their purchases leave the list */
  addExport: (file: string, text: string) => void
  /** The file wasn't loaded: one of its purchases, or all, go back to the list */
  returnExported: (n: number, purchaseId?: string) => void
  /** Fuel that came in or out of an own tank, or a measurement */
  addTankNote: (note: Omit<TankNote, 'id'>) => void
  removeTankNote: (id: string) => void
  /** Notices the Admin read, and the ones that already popped up, by request */
  markRead: (seen: string[], told: string[]) => void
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

  // With the app open in two tabs, both show the same: otherwise the last one to save would erase what the other did.
  const tabs = useRef<BroadcastChannel | null>(null)
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const channel = new BroadcastChannel('clara-fleet-v2')
    channel.onmessage = ({ data }: MessageEvent<{ work: Work } | 'data'>) =>
      data === 'data' ? setAttempt((n) => n + 1) : setWork(data.work)
    tabs.current = channel
    return () => channel.close()
  }, [])

  useEffect(() => {
    if (loaded) describeData(loaded.isSample)
  }, [loaded])

  const model = useMemo(
    () => loaded && withWork(loaded.model, work.resolutions, work.rules, work.fleet, work.requests, work.exports, work.tankNotes),
    [loaded, work.resolutions, work.rules, work.fleet, work.requests, work.exports, work.tankNotes],
  )

  const state = useMemo<AppState | null>(() => {
    if (!loaded || !view || !model) return null
    const original = loaded.model
    const today = original.closing.slice(0, 10)
    const update = (next: Work) => {
      setWork(next)
      if (persistent) {
        saveWork(next).catch(() => setPersistent(false))
        tabs.current?.postMessage({ work: next })
      }
    }
    /** Back to the whole list, so that a filter left on doesn't hide the new request. */
    const showAll = () => setViewState((v) => ({ ...v!, state: 'all', reason: '', fleetId: '' }))
    /** Without signal nothing is sent: it waits on the phone. */
    const keep = (x: Parameters<typeof wait>[4]) => {
      const outbox = wait(model, work.outbox, work.requests, work.limits, x)
      update({ ...work, outbox })
      return outbox.at(-1)!.id
    }
    const change = (requestId: string, how: (r: NewRequest) => NewRequest) =>
      update({ ...work, requests: work.requests.map((r) => (r.id === requestId ? how(r) : r)) })
    const fleet = (next: Partial<FleetChanges>) => update({ ...work, fleet: { ...work.fleet, ...next } })
    const files = original.data.policies
    return measured({
      model,
      original,
      isSample: loaded.isSample,
      persistent,
      work,
      view,
      setView: (change) => setViewState((v) => ({ ...v!, ...change })),
      send: (form) => {
        if (work.noSignal) {
          requestSent(null, form)
          return keep({ form })
        }
        const request = submitRequest(model, form, work.requests, work.limits)
        requestSent(request, form)
        update({ ...work, requests: [...work.requests, request] })
        showAll()
        return request.id
      },
      sendCase: (test, form) => {
        if (work.noSignal) {
          requestSent(null, form, test.code)
          return keep({ form, test: test.code, earlier: test.earlier })
        }
        const others = work.requests.filter((r) => r.test !== test.code)
        const { made, request } = runCase(model, { form, earlier: test.earlier }, others, work.limits)
        const sent = { ...request, test: test.code }
        requestSent(sent, form, test.code)
        const gone = work.requests.filter((r) => r.test === test.code).map((r) => r.id)
        update({ ...withoutMarks(work, gone), requests: [...others, ...made.map((r) => ({ ...r, test: test.code, setup: true })), sent] })
        showAll()
        return sent.id
      },
      setSignal: (on) => {
        if (!on || !work.outbox.length) return update({ ...work, noSignal: !on })
        const requests = deliver(model, work.outbox, work.requests, work.limits)
        const stay = new Set(requests)
        // A case sent again takes the place of the one before.
        const gone = work.requests.filter((r) => !stay.has(r)).map((r) => r.id)
        update({ ...withoutMarks(work, gone), requests, outbox: [], noSignal: false })
        showAll()
      },
      setPaidWaiting: (id, paid) => update({ ...work, outbox: work.outbox.map((w) => (w.id === id ? { ...w, paid } : w)) }),
      discardWaiting: (id) => update({ ...work, outbox: work.outbox.filter((w) => w.id !== id) }),
      forgetRequests: () => update({ ...withoutMarks(work, work.requests.map((r) => r.id)), requests: [], outbox: [], noSignal: false }),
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
        const { labels } = model.byId.get(purchaseId)!
        const before = answer.question === 'vehicle' ? labels.vehicleReasons : answer.question === 'card' ? ['assignment'] : labels.papersReasons
        const next = { ...answer, purchaseId, reason, at: original.closing, before }
        const back = answer.question === 'vehicle' && answer.stillInUse
        update({
          ...work,
          resolutions: withResolution(work.resolutions, next),
          fleet: back
            ? { ...work.fleet, vehicles: { ...work.fleet.vehicles, [answer.vehicleId]: { retiredOn: null, reason, at: original.closing, from: purchaseId } } }
            : work.fleet,
        })
      },
      resolveInvoice: (purchaseId, ownerId, reason) => {
        const { labels } = model.byId.get(purchaseId)!
        const record = { reason, at: original.closing, before: labels.papersReasons }
        update({ ...work, resolutions: withInvoiceOwner(work.resolutions, [purchaseId, ...labels.sharedWith], ownerId, record) })
      },
      reopen: (purchaseId, question) => {
        // The answer about an invoice was for all the purchases that show it.
        const group = question === 'repeated-invoice' ? [purchaseId, ...model.byId.get(purchaseId)!.labels.sharedWith] : [purchaseId]
        const vehicles = Object.entries(work.fleet.vehicles).filter(([, c]) => question !== 'vehicle' || c.from !== purchaseId)
        update({
          ...work,
          resolutions: group.reduce((list, id) => withoutResolution(list, id, question), work.resolutions),
          refunds: question === 'amount' || question === 'repeated-invoice' ? work.refunds.filter((id) => !group.includes(id)) : work.refunds,
          fleet: { ...work.fleet, vehicles: Object.fromEntries(vehicles) },
        })
      },
      setRetired: (vehicleId, retiredOn, reason) => {
        const { [vehicleId]: _, ...rest } = work.fleet.vehicles
        const inFiles = original.look.vehicles.get(vehicleId)
        // Back to what the files say: it no longer counts as a change.
        const same = retiredOn ? inFiles?.retiredOn?.slice(0, 10) === retiredOn : !!inFiles && !isRetiredOn(inFiles, today)
        fleet({ vehicles: same ? rest : { ...rest, [vehicleId]: { retiredOn, reason, at: original.closing } } })
      },
      setCardBlocked: (cardId, blocked, reason) => {
        const { [cardId]: _, ...rest } = work.fleet.cards
        const inFiles = original.look.cards.get(cardId)
        const same = !!inFiles && isCardBlockedAt(inFiles, original.closing) === blocked
        fleet({ cards: same ? rest : { ...rest, [cardId]: { blocked, reason, at: original.closing } } })
      },
      setPrice: (siteId, change) =>
        fleet({ stations: { ...work.fleet.stations, [siteId]: withPrice(work.fleet.stations[siteId], change) } }),
      resetPrices: (siteId) => {
        const { [siteId]: _, ...stations } = work.fleet.stations
        fleet({ stations })
      },
      askDriver: (purchaseId) =>
        update({ ...work, driverAsks: [...work.driverAsks.filter((id) => id !== purchaseId), purchaseId] }),
      setRefunded: (purchaseId, refunded) =>
        update({ ...work, refunds: [...work.refunds.filter((id) => id !== purchaseId), ...(refunded ? [purchaseId] : [])] }),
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
      simulate: (requestId, outcome) => {
        if (outcome) return change(requestId, (r) => withPayment(model, r, outcome))
        const requests = work.requests.map((r) => (r.id === requestId ? { ...r, paid: undefined, outcome: undefined } : r))
        update({ ...withoutMarks(work, [requestId]), requests })
      },
      addExport: (file, text) => {
        const { ready } = closingLists(model, view.period)
        update({ ...work, exports: withExport(work.exports, { at: original.closing, period: view.period, file, text }, ready) })
      },
      returnExported: (n, purchaseId) => update({ ...work, exports: giveBack(work.exports, n, purchaseId) }),
      addTankNote: (note) => update({ ...work, tankNotes: [...work.tankNotes, { ...note, id: nextNote(work.tankNotes) }] }),
      removeTankNote: (id) => update({ ...work, tankNotes: work.tankNotes.filter((n) => n.id !== id) }),
      markRead: (seen, told) => {
        const requests = markNotices(work.requests, seen, told)
        if (requests !== work.requests) update({ ...work, requests })
      },
      replaceData: async (dataset) => {
        const next = buildModel(dataset ?? (await sample()))
        if (persistent) {
          await replaceAll(dataset).then(() => tabs.current?.postMessage('data')).catch(() => setPersistent(false))
        }
        setLoaded({ model: next, isSample: !dataset })
        setWork(emptyWork())
        setViewState(firstView(next))
      },
    })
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
