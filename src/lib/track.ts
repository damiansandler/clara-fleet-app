import type { AppState } from '@/app-state'
import type { NewRequest } from '@/rules/new-request'

/**
 * Counts what is used in the app with Amplitude. The list of events is in docs/tracking-plan.md.
 * It sends which screen and which action, never what someone wrote, a name, a plate, an amount, a code of the data or a file.
 * If Amplitude is blocked or fails, the app works the same.
 */

/** The project's ingestion key. It is public by design: it can only add events, not read them. */
const KEY = '2464db35f6589396a3bfdd15e76ec64a'
/** Only the published app measures. A copy, the tests or the films of the help don't. */
const HOST = 'clara-fleet-app.up.railway.app'

type Props = Record<string, string | number | boolean | undefined>
type Library = typeof import('@amplitude/analytics-browser/lite')

const SCREENS: Record<string, string> = {
  cargas: 'fill-ups', contabilidad: 'accounting', cierre: 'accounting', reportes: 'reports', tanques: 'own-tanks', reglas: 'rules',
  vehiculos: 'vehicles', flota: 'vehicles', conductores: 'drivers', tarjetas: 'cards', estaciones: 'stations',
}
const ONE: Record<string, string> = { 'fill-ups': 'fill-up', vehicles: 'vehicle', cards: 'card', stations: 'station' }

/** The name of a screen, from its address. The address itself has codes of the data, so it's never sent. */
export function screenOf(hash: string): { page: string; role?: 'admin' | 'driver' } {
  const [area, section, id] = hash.replace(/^#\/?/, '').split('?')[0].split('/')
  if (area === 'ayuda') return { page: 'help' }
  if (area === 'conductor') return { page: 'driver', role: 'driver' }
  if (area !== 'admin') return { page: 'start' }
  const page = SCREENS[section] ?? 'dashboard'
  return { page: (id && ONE[page]) || page, role: 'admin' }
}

/** What came in the address from the website: the anonymous number of the visit and which link was used. */
export function arrivalOf(search: string, now: number) {
  const from = new URLSearchParams(search)
  const id = from.get('ampDeviceId') ?? ''
  const session = Number(from.get('ampSessionId'))
  const fresh = Number(from.get('ampTimestamp')) > now && /^[\w-]{10,64}$/.test(id)
  return {
    visit: fresh ? { deviceId: id, ...(session > 0 && { sessionId: session }) } : {},
    ref: (from.get('ref') ?? '').toLowerCase().replace(/[^a-z0-9.]+/g, '-').slice(0, 60) || undefined,
    /** ?internal=1 marks this browser as ours, and ?internal=off as anybody's. */
    internal: from.has('internal') ? from.get('internal') !== 'off' : undefined,
  }
}
const IN_ADDRESS = ['ampDeviceId', 'ampSessionId', 'ampTimestamp', 'internal', 'ref']

/** Some browsers don't allow storage: then the mark lasts as long as the page. */
function kept(store: 'localStorage' | 'sessionStorage', name: string, value?: string | null) {
  try {
    if (value === null) window[store].removeItem(name)
    else if (value !== undefined) window[store].setItem(name, value)
    return window[store].getItem(name) ?? undefined
  } catch {
    return value ?? undefined
  }
}

let library: Library | undefined
let on = false
const waiting: [string, Props][] = []
const common: Props = { site: 'app' }

export function track(name: string, props: Props = {}) {
  if (!on) return
  const all = { ...common, language: document.documentElement.lang, ...props }
  if (library) library.track(name, all)
  else waiting.push([name, all])
}

/** A link of ours to another of our sites: it's counted, and the visit goes on there with the same anonymous number. */
export function leaveTo(link: HTMLAnchorElement, name: string, location: string) {
  track('Link Clicked', { link: name, location })
  if (!on || !library) return
  const before = link.getAttribute('href')!
  const url = new URL(link.href)
  const add = {
    ampDeviceId: library.getDeviceId(), ampSessionId: library.getSessionId(), ampTimestamp: Date.now() + 5 * 60_000,
    internal: common.traffic === 'internal' ? '1' : undefined, ref: common.ref,
  }
  for (const [key, value] of Object.entries(add)) if (value) url.searchParams.set(key, String(value))
  // Only the address that opens now carries it. The link stays as it was for whoever copies it.
  link.href = url.href
  setTimeout(() => link.setAttribute('href', before))
}

/** Whether the example is in use or someone's own files. */
export const describeData = (isSample: boolean) => {
  common.data = isSample ? 'sample' : 'own'
}

export function requestSent(request: Pick<NewRequest, 'channel' | 'decision'> | null, form: { channel?: string }, test?: string) {
  track('Request Sent', {
    how: form.channel ?? 'form',
    case: test ?? 'none',
    result: request ? request.decision.outcome : 'waiting-for-signal',
    reason: request?.decision.findings[0]?.code,
  })
}

/** The actions of the app that count, and what is said about each one. */
const ACTIONS: { [K in keyof AppState]?: AppState[K] extends (...args: infer A) => unknown ? (...args: A) => [string, Props?] | null : never } = {
  ask: () => ['Exception Requested'],
  answer: (_, granted) => ['Exception Answered', { granted }],
  simulate: (_, outcome) => outcome && ['Payment Simulated', { outcome }],
  resolve: (_, answer) => ['Fill-up Resolved', { question: answer.question }],
  resolveInvoice: () => ['Fill-up Resolved', { question: 'repeated-invoice' }],
  setReviewed: (_, reviewed) => (reviewed ? ['Fill-up Resolved', { question: 'marked-as-reviewed' }] : null),
  askDriver: () => ['Driver Asked', { about: 'vehicle' }],
  askReceipt: () => ['Driver Asked', { about: 'receipt' }],
  setLimit: () => ['Setting Changed', { setting: 'card-limit' }],
  setRules: () => ['Setting Changed', { setting: 'rule' }],
  setStations: () => ['Setting Changed', { setting: 'blocked-stations' }],
  setRetired: () => ['Setting Changed', { setting: 'vehicle-in-use' }],
  setCardBlocked: () => ['Setting Changed', { setting: 'card-blocked' }],
  setPrice: () => ['Setting Changed', { setting: 'station-price' }],
  addTankNote: (note) => ['Tank Movement Added', { kind: note.kind }],
  addExport: () => ['File Downloaded', { file: 'journal-entries' }],
  replaceData: (dataset) => (dataset ? ['Data Uploaded', { result: 'loaded' }] : ['Sample Data Restored']),
}

/** The same actions, counted when someone uses them. */
export function measured(state: AppState): AppState {
  const counted = Object.entries(ACTIONS).map(([name, say]) => {
    const act = state[name as keyof AppState] as (...args: unknown[]) => unknown
    return [name, (...args: unknown[]) => {
      const result = act(...args)
      const event = (say as (...args: unknown[]) => [string, Props?] | null)(...args)
      if (event) track(...event)
      return result
    }]
  })
  return { ...state, ...Object.fromEntries(counted) }
}

let role: string | undefined
/** Nothing yet: the first screen can have an empty address, and it counts too. */
let shown: string | undefined
function screenShown() {
  const path = window.location.hash.split('?')[0]
  if (path === shown) return
  shown = path
  const screen = screenOf(path)
  if (screen.role && screen.role !== role) track('Role Entered', { role: screen.role })
  if (screen.role || screen.page === 'start') role = screen.role
  track('Page Viewed', { ...screen })
}

/** Starts counting. Neither here nor in a browser that asks not to be followed does it load anything if it shouldn't. */
export function startTracking() {
  const { visit, ref, internal } = arrivalOf(window.location.search, Date.now())
  const url = new URL(window.location.href)
  // Out of the address, so that nobody shares it by mistake.
  if (IN_ADDRESS.some((name) => url.searchParams.has(name))) {
    for (const name of IN_ADDRESS) url.searchParams.delete(name)
    try {
      window.history.replaceState(window.history.state, '', url)
    } catch {
      // A page inside another one may not be allowed to.
    }
  }
  if (window.location.hostname !== HOST || (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl) return

  on = true
  const ours = kept('localStorage', 'clara-fleet-internal', internal === undefined ? undefined : internal ? '1' : null)
  common.traffic = navigator.webdriver ? 'automated' : ours ? 'internal' : 'visitor'
  common.ref = kept('sessionStorage', 'clara-fleet-ref', ref)

  screenShown()
  window.addEventListener('hashchange', screenShown)
  // What is left to send when the page closes.
  window.addEventListener('pagehide', () => {
    library?.setTransport('beacon')
    library?.flush()
  })
  // The page can come back as it was, with Back.
  window.addEventListener('pageshow', () => library?.setTransport('fetch'))
  void load(visit)
}

async function load(visit: { deviceId?: string; sessionId?: number }) {
  try {
    const amplitude = await import('@amplitude/analytics-browser/lite')
    await amplitude.init(KEY, {
      ...visit,
      serverUrl: `${window.location.origin}/relay/e`,
      // Amplitude's own settings page can't turn anything else on.
      remoteConfig: { fetchRemoteConfig: false },
      enableDiagnostics: false,
      autocapture: false,
    }).promise
    const visitor = new amplitude.Identify().setOnce('first_site', 'app')
    if (common.ref) visitor.setOnce('first_ref', String(common.ref))
    amplitude.identify(visitor)
    library = amplitude
    for (const [name, props] of waiting.splice(0)) amplitude.track(name, props)
  } catch (error) {
    on = false
    waiting.length = 0
    console.warn('Amplitude did not start', error)
  }
}
