import { round2 } from '../data/operations';
export const nextNumber = (list) => Math.max(0, ...list.map((e) => e.n)) + 1;
export function withExport(list, made, purchases) {
    if (!purchases.length)
        return list;
    const amount = round2(purchases.reduce((s, p) => s + p.amount, 0));
    return [...list, { ...made, n: nextNumber(list), count: purchases.length, amount, ids: purchases.map((p) => p.op.id), returned: [] }];
}
/** The ones of a file that are still counted as exported */
export const standing = (e) => e.ids.filter((id) => !e.returned.includes(id));
/** Puts back on the list the purchases of a file: one of them, or all. */
export const giveBack = (list, n, id) => list.map((e) => (e.n === n ? { ...e, returned: id ? [...new Set([...e.returned, id])] : e.ids } : e));
/** A new request can take the number of one that was erased, so the file no longer answers for it. */
export const withoutIds = (list, ids) => {
    const keep = (all) => all.filter((id) => !ids.includes(id));
    return list.map((e) => ({ ...e, ids: keep(e.ids), returned: keep(e.returned) }));
};
/** What is ready and already in a file stops being on the list, so it's never exported twice without knowing. */
export function markExported(purchases, list) {
    const last = new Map();
    for (const e of list)
        for (const id of e.ids)
            last.set(id, { n: e.n, at: e.at, file: e.file, returned: e.returned.includes(id) });
    if (!last.size)
        return purchases;
    return purchases.map((p) => {
        const exported = last.get(p.op.id);
        if (!exported)
            return p;
        return { ...p, exported, state: p.state === 'ready' && !exported.returned ? 'exported' : p.state };
    });
}
