/** Rejections an Admin can let through once. The others need the data or the request to be corrected first. */
export const EXCEPTIONS = ['card-limit', 'blocked-site', 'fillups-per-day'];
/** If there are several reasons to reject, all of them have to admit an exception. */
export const admitsException = (d) => d.outcome === 'rejected' && d.findings.every((f) => f.action !== 'reject' || EXCEPTIONS.includes(f.code));
/** Where a request stands. The decision of the rules is never rewritten. */
export function stageOf(r) {
    if (r.decision.outcome !== 'rejected')
        return 'approved';
    if (r.answer)
        return r.answer.granted ? 'granted' : 'denied';
    return r.asked ? 'asked' : 'rejected';
}
/** The driver can pay it, so it counts as a purchase for the next request. */
export const canPay = (r) => ['approved', 'granted'].includes(stageOf(r));
export function askException(r, reason, at) {
    return stageOf(r) === 'rejected' && admitsException(r.decision) ? { ...r, asked: { reason, at } } : r;
}
/** The Admin can also authorize a rejected request nobody asked about, for example after a call. */
export function answerException(r, granted, reason, at) {
    const open = ['rejected', 'asked'].includes(stageOf(r)) && admitsException(r.decision);
    return open ? { ...r, answer: { granted, reason, at } } : r;
}
