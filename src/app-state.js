import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { giveBack, withExport } from './closing/exports';
import { closingLists } from './closing/pending';
import { withInvoiceOwner, withoutResolution, withResolution } from './closing/resolve';
import { buildModel, withWork } from './data/model';
import { readFiles } from './data/read-files';
import { loadSample } from './data/sample';
import { emptyWork, load, replaceAll, saveWork, withoutMarks } from './data/storage';
import { changeSites, changeValues } from './rules/changes';
import { isCardBlockedAt, isRetiredOn } from './rules/decide';
import { runCase } from './rules/demo-cases';
import { answerException, askException } from './rules/exception';
import { withPrice } from './rules/fleet-changes';
import { submitRequest } from './rules/new-request';
import { markNotices } from './rules/notices';
import { withPayment } from './rules/payment';
const Context = createContext(null);
export function useApp() {
    const state = useContext(Context);
    if (!state)
        throw new Error('useApp outside AppProvider');
    return state;
}
const firstView = (model) => ({ period: model.period, summaryFleet: '', fleetId: '', state: 'all', reason: '' });
async function sample() {
    const result = readFiles(await loadSample());
    if (!result.ok)
        throw new Error(JSON.stringify(result.problems));
    return result.dataset;
}
export function AppProvider(props) {
    const [loaded, setLoaded] = useState(null);
    const [work, setWork] = useState(emptyWork);
    const [persistent, setPersistent] = useState(true);
    const [view, setViewState] = useState(null);
    const [attempt, setAttempt] = useState(0);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        let current = true;
        const start = async () => {
            const saved = await load();
            const model = buildModel(saved.dataset ?? (await sample()));
            if (!current)
                return;
            setLoaded({ model, isSample: !saved.dataset });
            setWork(saved.work);
            setPersistent(saved.persistent);
            setViewState(firstView(model));
        };
        start().catch(() => current && setFailed(true));
        return () => {
            current = false;
        };
    }, [attempt]);
    // With the app open in two tabs, both show the same: otherwise the last one to save would erase what the other did.
    const tabs = useRef(null);
    useEffect(() => {
        if (typeof BroadcastChannel === 'undefined')
            return;
        const channel = new BroadcastChannel('clara-fleet-v2');
        channel.onmessage = ({ data }) => data === 'data' ? setAttempt((n) => n + 1) : setWork(data.work);
        tabs.current = channel;
        return () => channel.close();
    }, []);
    const model = useMemo(() => loaded && withWork(loaded.model, work.resolutions, work.rules, work.fleet, work.requests, work.exports), [loaded, work.resolutions, work.rules, work.fleet, work.requests, work.exports]);
    const state = useMemo(() => {
        if (!loaded || !view || !model)
            return null;
        const original = loaded.model;
        const today = original.closing.slice(0, 10);
        const update = (next) => {
            setWork(next);
            if (persistent) {
                saveWork(next).catch(() => setPersistent(false));
                tabs.current?.postMessage({ work: next });
            }
        };
        /** Back to the whole list, so that a filter left on doesn't hide the new request. */
        const showAll = () => setViewState((v) => ({ ...v, state: 'all', reason: '', fleetId: '' }));
        const change = (requestId, how) => update({ ...work, requests: work.requests.map((r) => (r.id === requestId ? how(r) : r)) });
        const fleet = (next) => update({ ...work, fleet: { ...work.fleet, ...next } });
        const files = original.data.policies;
        return {
            model,
            original,
            isSample: loaded.isSample,
            persistent,
            work,
            view,
            setView: (change) => setViewState((v) => ({ ...v, ...change })),
            send: (form) => {
                const request = submitRequest(model, form, work.requests, work.limits);
                update({ ...work, requests: [...work.requests, request] });
                showAll();
                return request;
            },
            sendCase: (test, form) => {
                const others = work.requests.filter((r) => r.test !== test.code);
                const { made, request } = runCase(model, { form, earlier: test.earlier }, others, work.limits);
                const sent = { ...request, test: test.code };
                const gone = work.requests.filter((r) => r.test === test.code).map((r) => r.id);
                update({ ...withoutMarks(work, gone), requests: [...others, ...made.map((r) => ({ ...r, test: test.code, setup: true })), sent] });
                showAll();
                return sent;
            },
            forgetRequests: () => update({ ...withoutMarks(work, work.requests.map((r) => r.id)), requests: [] }),
            setLimit: (cardId, limit) => {
                const limits = { ...work.limits, [cardId]: limit };
                // Back to the original value: it no longer counts as a change.
                if (model.look.cards.get(cardId)?.limit === limit)
                    delete limits[cardId];
                update({ ...work, limits });
            },
            resetLimits: (cardIds) => update({
                ...work,
                limits: Object.fromEntries(Object.entries(work.limits).filter(([id]) => !cardIds.includes(id))),
            }),
            setRules: (fleetIds, values) => update({ ...work, rules: changeValues(work.rules, files, today, fleetIds, values) }),
            setStations: (fleetIds, blocked) => update({ ...work, rules: changeSites(work.rules, files, today, fleetIds, blocked) }),
            resolve: (purchaseId, answer, reason) => {
                const { labels } = model.byId.get(purchaseId);
                const before = answer.question === 'vehicle' ? labels.vehicleReasons : answer.question === 'card' ? ['assignment'] : labels.papersReasons;
                const next = { ...answer, purchaseId, reason, at: original.closing, before };
                const back = answer.question === 'vehicle' && answer.stillInUse;
                update({
                    ...work,
                    resolutions: withResolution(work.resolutions, next),
                    fleet: back
                        ? { ...work.fleet, vehicles: { ...work.fleet.vehicles, [answer.vehicleId]: { retiredOn: null, reason, at: original.closing, from: purchaseId } } }
                        : work.fleet,
                });
            },
            resolveInvoice: (purchaseId, ownerId, reason) => {
                const { labels } = model.byId.get(purchaseId);
                const record = { reason, at: original.closing, before: labels.papersReasons };
                update({ ...work, resolutions: withInvoiceOwner(work.resolutions, [purchaseId, ...labels.sharedWith], ownerId, record) });
            },
            reopen: (purchaseId, question) => {
                // The answer about an invoice was for all the purchases that show it.
                const group = question === 'repeated-invoice' ? [purchaseId, ...model.byId.get(purchaseId).labels.sharedWith] : [purchaseId];
                const vehicles = Object.entries(work.fleet.vehicles).filter(([, c]) => question !== 'vehicle' || c.from !== purchaseId);
                update({
                    ...work,
                    resolutions: group.reduce((list, id) => withoutResolution(list, id, question), work.resolutions),
                    refunds: question === 'amount' || question === 'repeated-invoice' ? work.refunds.filter((id) => !group.includes(id)) : work.refunds,
                    fleet: { ...work.fleet, vehicles: Object.fromEntries(vehicles) },
                });
            },
            setRetired: (vehicleId, retiredOn, reason) => {
                const { [vehicleId]: _, ...rest } = work.fleet.vehicles;
                const inFiles = original.look.vehicles.get(vehicleId);
                // Back to what the files say: it no longer counts as a change.
                const same = retiredOn ? inFiles?.retiredOn?.slice(0, 10) === retiredOn : !!inFiles && !isRetiredOn(inFiles, today);
                fleet({ vehicles: same ? rest : { ...rest, [vehicleId]: { retiredOn, reason, at: original.closing } } });
            },
            setCardBlocked: (cardId, blocked, reason) => {
                const { [cardId]: _, ...rest } = work.fleet.cards;
                const inFiles = original.look.cards.get(cardId);
                const same = !!inFiles && isCardBlockedAt(inFiles, original.closing) === blocked;
                fleet({ cards: same ? rest : { ...rest, [cardId]: { blocked, reason, at: original.closing } } });
            },
            setPrice: (siteId, change) => fleet({ stations: { ...work.fleet.stations, [siteId]: withPrice(work.fleet.stations[siteId], change) } }),
            resetPrices: (siteId) => {
                const { [siteId]: _, ...stations } = work.fleet.stations;
                fleet({ stations });
            },
            askDriver: (purchaseId) => update({ ...work, driverAsks: [...work.driverAsks.filter((id) => id !== purchaseId), purchaseId] }),
            setRefunded: (purchaseId, refunded) => update({ ...work, refunds: [...work.refunds.filter((id) => id !== purchaseId), ...(refunded ? [purchaseId] : [])] }),
            setReviewed: (purchaseId, reviewed) => update({
                ...work,
                reviewed: [...work.reviewed.filter((id) => id !== purchaseId), ...(reviewed ? [purchaseId] : [])],
            }),
            askReceipt: (purchaseId) => update({ ...work, receiptAsks: [...work.receiptAsks.filter((id) => id !== purchaseId), purchaseId] }),
            ask: (requestId, reason) => change(requestId, (r) => askException(r, reason, original.closing)),
            answer: (requestId, granted, reason) => change(requestId, (r) => answerException(r, granted, reason, original.closing)),
            simulatePayment: (requestId, paid) => {
                if (paid)
                    return change(requestId, (r) => withPayment(model, r));
                const requests = work.requests.map((r) => (r.id === requestId ? { ...r, paid: undefined } : r));
                update({ ...withoutMarks(work, [requestId]), requests });
            },
            addExport: (file, text) => {
                const { ready } = closingLists(model, view.period);
                update({ ...work, exports: withExport(work.exports, { at: original.closing, period: view.period, file, text }, ready) });
            },
            returnExported: (n, purchaseId) => update({ ...work, exports: giveBack(work.exports, n, purchaseId) }),
            markRead: (seen, told) => {
                const requests = markNotices(work.requests, seen, told);
                if (requests !== work.requests)
                    update({ ...work, requests });
            },
            replaceData: async (dataset) => {
                const next = buildModel(dataset ?? (await sample()));
                if (persistent) {
                    await replaceAll(dataset).then(() => tabs.current?.postMessage('data')).catch(() => setPersistent(false));
                }
                setLoaded({ model: next, isSample: !dataset });
                setWork(emptyWork());
                setViewState(firstView(next));
            },
        };
    }, [loaded, model, view, work, persistent]);
    if (failed) {
        return props.failed(() => {
            setFailed(false);
            setAttempt((n) => n + 1);
        });
    }
    if (!state)
        return props.loading;
    return _jsx(Context, { value: state, children: props.children });
}
