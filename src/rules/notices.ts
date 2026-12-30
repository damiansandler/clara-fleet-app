import { type Stage, stageOf } from './exception'
import type { NewRequest } from './new-request'

/** What the Admin is told about a request: the answer the app gave on its own, or that the driver is waiting for one. */
export interface Notice {
  request: NewRequest
  stage: Stage
  /** What the Admin answered isn't news for the Admin */
  unread: boolean
}

const numberOf = (r: NewRequest) => Number(/\d+$/.exec(r.id)?.[0] ?? 0)
const isNews = (stage: Stage) => stage !== 'granted' && stage !== 'denied'

/** One per request, except those the app made to set up a test case. Whoever waits for an answer goes first, and then the newest. */
export function noticesOf(requests: NewRequest[]): Notice[] {
  return requests
    .filter((r) => !r.setup)
    .map((request) => {
      const stage = stageOf(request)
      return { request, stage, unread: isNews(stage) && request.seen !== stage }
    })
    .sort((a, b) => Number(b.stage === 'asked') - Number(a.stage === 'asked') || numberOf(b.request) - numberOf(a.request))
}

/** The ones that haven't popped up yet */
export const untold = (notices: Notice[]) => notices.filter((n) => n.unread && n.request.told !== n.stage)

/**
 * Marks as read, or as already popped up, how the requests stand now. If the driver asks for an authorization later, it's news again.
 * The same list comes back if there was nothing to mark.
 */
export function markNotices(requests: NewRequest[], seen: string[], told: string[]): NewRequest[] {
  const next = requests.map((r) => {
    const stage = stageOf(r)
    const read = seen.includes(r.id) && r.seen !== stage
    const shown = told.includes(r.id) && r.told !== stage
    return read || shown ? { ...r, ...(read && { seen: stage }), ...(shown && { told: stage }) } : r
  })
  return next.some((r, i) => r !== requests[i]) ? next : requests
}
