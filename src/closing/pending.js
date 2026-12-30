import { dayOf } from '../data/operations';
import { inPeriod } from '../metrics/spending';
import { stageOf } from '../rules/exception';
/** Whole days between two dates, by the calendar of the files. */
export const daysWaiting = (at, closing) => Math.round((Date.parse(dayOf(closing)) - Date.parse(dayOf(at))) / 864e5);
/** What the closing needs. What is pending is always complete; what is ready follows the period. */
export function closingLists(model, period) {
    const of = (state) => model.purchases.filter((p) => p.state === state);
    const ready = of('ready');
    const inside = ready.filter((p) => inPeriod(p.op.at, period));
    return { review: of('review'), waiting: of('waiting'), ready: inside, readyOutside: ready.length - inside.length };
}
/** What a purchase that isn't complete is waiting for. The charge comes by itself; a receipt can be asked for. */
export const waitsFor = (p) => p.state !== 'waiting' ? null : p.labels.papersReasons.includes('no-charge') ? 'charge' : 'documents';
/** Why it has to be reviewed. An answered question no longer counts as a reason. */
export function reasonsOf(p) {
    const { open } = p.settled;
    const papers = p.labels.papers === 'mismatch' ? p.labels.papersReasons.filter((r) => open.includes(r)) : [];
    // The invoice was confirmed and its amount doesn't match: a new question, not one of the data.
    const later = open.includes('amount') && !papers.includes('amount') ? ['amount'] : [];
    return [...papers, ...later, ...(open.includes('vehicle') ? p.labels.vehicleReasons : []), ...(open.includes('card') ? ['assignment'] : [])];
}
/** What is said under the state: why it needs a review, or what it waits for. */
export const notesOf = (p) => p.state === 'review'
    ? reasonsOf(p)
    : p.state === 'waiting'
        ? p.labels.papers === 'waiting' ? p.labels.papersReasons : ['no-documents']
        : [];
const kindOf = (open) => open.some((q) => q !== 'vehicle' && q !== 'card') ? 'papers' : open.includes('vehicle') ? 'vehicle' : 'card';
/** What to solve first: whoever is waiting at a station and then the oldest purchases to review. */
export function mostUrgent(model, requests, howMany) {
    const asked = requests.filter((r) => stageOf(r) === 'asked').map((request) => ({ kind: 'authorize', request }));
    const review = model.purchases
        .filter((p) => p.state === 'review')
        .sort((a, b) => Date.parse(a.op.at) - Date.parse(b.op.at))
        .map((purchase) => ({
        kind: kindOf(purchase.settled.open),
        purchase,
    }));
    return [...asked, ...review].slice(0, howMany);
}
