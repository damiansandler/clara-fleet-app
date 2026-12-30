import type { Model } from '../data/model'
import { shift } from '../data/operations'
import { decide, type Finding } from './decide'
import { type Earlier, runCase } from './demo-cases'
import { type NewRequest, nextId, type RequestForm } from './new-request'
import { withPayment } from './payment'

/** A request made without signal: it stays on the phone, and nobody has decided anything about it. */
export interface Waiting {
  id: string
  form: RequestForm
  /** When it was made */
  at: string
  /** The driver paid without waiting for the answer */
  paid: boolean
  /** The test case it was made for, and the fill-ups that case needs before */
  test?: string
  earlier?: Earlier[]
  /** What the phone found when it was made, with the data it had then. What the Admin changes later isn't there. */
  phone?: { found: Finding[]; limits: Record<string, number> }
}

const PREFIX = 'espera-'

/** The clock of the demo stands still. What was done without signal is an hour older than what arrives when it comes back. */
const WITHOUT_SIGNAL = 60

/** `sent` are the requests made before: none of them can share the name of one that waits. */
export function wait(
  model: Model,
  list: Waiting[],
  sent: NewRequest[],
  limits: Record<string, number>,
  x: Pick<Waiting, 'form' | 'test' | 'earlier'>,
): Waiting[] {
  const others = x.test ? list.filter((w) => w.test !== x.test) : list
  const n = Math.max(0, ...[...list, ...sent.flatMap((r) => r.offline ?? [])].map((w) => Number(w.id.slice(PREFIX.length)) || 0)) + 1
  // The phone also knows what was paid and is still waiting.
  const known = deliver(model, others.filter((w) => w.paid), x.test ? sent.filter((r) => r.test !== x.test) : sent, limits)
  const { findings } = runCase(model, { form: x.form, earlier: x.earlier ?? [] }, known, limits).request.decision
  return [...others, { ...x, id: `${PREFIX}${n}`, at: shift(model.closing, -WITHOUT_SIGNAL), paid: false, phone: { found: findings, limits } }]
}

/**
 * The signal is back: everything that was waiting is sent, in order. The app decides then.
 * If the driver had already paid, the network decided without the request: it joins that payment, and there isn't a second one.
 */
export function deliver(model: Model, list: Waiting[], requests: NewRequest[], limits: Record<string, number>): NewRequest[] {
  let all = requests
  for (const w of list) {
    const others = w.test ? all.filter((r) => r.test !== w.test) : all
    const mark = { offline: { id: w.id, at: w.at, paid: w.paid }, ...(w.test && { test: w.test }) }
    const { made, request } = runCase(model, { form: w.form, earlier: w.earlier ?? [] }, others, limits)
    const setup = made.map((r) => ({ ...r, test: w.test, setup: true }))
    const sent = w.paid ? lateRequest(model, w, [...others, ...made], limits) : request
    all = [...others, ...setup, { ...sent, ...mark }]
  }
  return all
}

/** What the network could check on its own: the card, the amount and the station. */
function lateRequest(model: Model, w: Waiting, earlier: NewRequest[], limits: Record<string, number>): NewRequest {
  const { form } = w
  const decision = decide(
    model.look,
    { at: shift(w.at, 2), cardId: form.cardId, siteId: form.siteId, amount: form.amount, request: null, late: true },
    { limits, previous: [], position: null },
  )
  const request: NewRequest = { ...form, id: nextId(earlier), at: w.at, decision, offline: { id: w.id, at: w.at, paid: true } }
  return withPayment(model, request)
}
