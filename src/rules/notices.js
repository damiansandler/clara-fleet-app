import { stageOf } from './exception';
const numberOf = (r) => Number(/\d+$/.exec(r.id)?.[0] ?? 0);
const isNews = (stage) => stage !== 'granted' && stage !== 'denied';
/** One per request, except those the app made to set up a test case. Whoever waits for an answer goes first, and then the newest. */
export function noticesOf(requests) {
    return requests
        .filter((r) => !r.setup)
        .map((request) => {
        const stage = stageOf(request);
        return { request, stage, unread: isNews(stage) && request.seen !== stage };
    })
        .sort((a, b) => Number(b.stage === 'asked') - Number(a.stage === 'asked') || numberOf(b.request) - numberOf(a.request));
}
/** The ones that haven't popped up yet */
export const untold = (notices) => notices.filter((n) => n.unread && n.request.told !== n.stage);
/**
 * Marks as read, or as already popped up, how the requests stand now. If the driver asks for an authorization later, it's news again.
 * The same list comes back if there was nothing to mark.
 */
export function markNotices(requests, seen, told) {
    const next = requests.map((r) => {
        const stage = stageOf(r);
        const read = seen.includes(r.id) && r.seen !== stage;
        const shown = told.includes(r.id) && r.told !== stage;
        return read || shown ? { ...r, ...(read && { seen: stage }), ...(shown && { told: stage }) } : r;
    });
    return next.some((r, i) => r !== requests[i]) ? next : requests;
}
