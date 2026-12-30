import { openDB } from 'idb';
import { withoutIds } from '../closing/exports';
import { hasFleetChanges, noFleetChanges } from '../rules/fleet-changes';
export const emptyWork = () => ({
    limits: {},
    requests: [],
    rules: { values: {}, sites: {} },
    resolutions: [],
    reviewed: [],
    receiptAsks: [],
    driverAsks: [],
    refunds: [],
    exports: [],
    fleet: noFleetChanges(),
});
/** Without what was answered or marked about some purchases. A new request can take the number of one that was erased. */
export function withoutMarks(w, ids) {
    const keep = (list) => list.filter((id) => !ids.includes(id));
    return {
        ...w,
        resolutions: w.resolutions.filter((r) => !ids.includes(r.purchaseId)),
        reviewed: keep(w.reviewed),
        receiptAsks: keep(w.receiptAsks),
        driverAsks: keep(w.driverAsks),
        refunds: keep(w.refunds),
        exports: withoutIds(w.exports, ids),
    };
}
/** Whether there is anything to erase */
export const hasWork = (w) => [w.requests, w.resolutions, w.reviewed, w.receiptAsks, w.driverAsks, w.refunds, w.exports].some((list) => list.length > 0) ||
    hasFleetChanges(w.fleet) ||
    [w.limits, w.rules.values, w.rules.sites].some((changes) => Object.keys(changes).length > 0);
const STORE = 'state';
// Its own name: the first version can be open in the same browser, with data of another shape.
let db = null;
const open = () => (db ??= openDB('clara-fleet-v2', 1, {
    upgrade: (d) => void d.createObjectStore(STORE),
}));
/** Some browsers don't allow storage, for example inside another page. The app then works until it's reloaded. */
export async function load() {
    try {
        const d = await open();
        const [dataset, work] = await Promise.all([d.get(STORE, 'dataset'), d.get(STORE, 'work')]);
        return { dataset: dataset ?? null, work: { ...emptyWork(), ...work }, persistent: true };
    }
    catch {
        return { dataset: null, work: emptyWork(), persistent: false };
    }
}
export async function saveWork(work) {
    await (await open()).put(STORE, work, 'work');
}
/** Data and work change together: there is never new data with the old requests. */
export async function replaceAll(dataset) {
    const tx = (await open()).transaction(STORE, 'readwrite');
    await Promise.all([tx.store.put(dataset, 'dataset'), tx.store.put(emptyWork(), 'work'), tx.done]);
}
