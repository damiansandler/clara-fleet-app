import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Check, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { findingTitle } from '@/components/finding-text';
import { RequestBadges, StateBadge } from '@/components/state-badge';
import { Badge, Button, Card, linkStyle, LinkButton, Plate, Select } from '@/components/ui';
import { cn } from '@/lib/cn';
import { day, dayHour, money, number, requestName } from '@/lib/format';
import { go, href } from '@/lib/router';
import { stageOf } from '@/rules/exception';
import { unpaid } from '@/rules/payment';
import { inPeriod } from '@/metrics/spending';
import { notesOf, reasonsOf, waitsFor } from '@/closing/pending';
import { AskReceipt } from './AskReceipt';
import { Layout } from './Layout';
import { NoData } from './NoData';
import { PeriodPicker } from './PeriodPicker';
const PAGE = 100;
const FILTERS = ['all', 'review', 'documents', 'charge', 'ready', 'exported'];
/** The filter it belongs to */
const groupOf = (p) => waitsFor(p) ?? p.state;
export function Purchases() {
    const { t } = useTranslation();
    const { model, work, view, setView } = useApp();
    const { state, fleetId, period } = view;
    const inFleet = useMemo(() => model.purchases.filter((p) => !fleetId || p.op.fleetId === fleetId).reverse(), [model, fleetId]);
    const pending = (p) => p.state === 'review' || p.state === 'waiting';
    // Pending purchases are always in sight, whatever the dates.
    const visible = useMemo(() => inFleet.filter((p) => pending(p) || inPeriod(p.op.at, period)), [inFleet, period]);
    const requests = unpaid(work.requests).filter((r) => !fleetId || model.look.cards.get(r.cardId)?.fleetId === fleetId).reverse();
    // Someone is standing at the station: those go first.
    requests.sort((a, b) => Number(stageOf(b) === 'asked') - Number(stageOf(a) === 'asked'));
    const reasons = new Map();
    for (const p of visible)
        if (p.state === 'review')
            for (const r of reasonsOf(p))
                reasons.set(r, (reasons.get(r) ?? 0) + 1);
    const reason = state === 'review' && reasons.has(view.reason) ? view.reason : '';
    const shown = visible.filter((p) => (state === 'all' || groupOf(p) === state) && (!reason || reasonsOf(p).includes(reason)));
    const count = (f) => f === 'all' ? visible.length + requests.length : visible.filter((p) => groupOf(p) === f).length;
    const active = new Set([...model.purchases.map((p) => p.op.fleetId), ...work.requests.map((r) => model.look.cards.get(r.cardId)?.fleetId)]);
    const fleets = model.data.fleets.filter((f) => active.has(f.id));
    const outside = shown.some((p) => !inPeriod(p.op.at, period));
    const [limit, setLimit] = useState(PAGE);
    useEffect(() => setLimit(PAGE), [state, reason, fleetId, period]);
    const news = state === 'all' ? requests : [];
    // What is pending shows anyway, so the list may not be empty
    const noneInside = (state === 'all' || state === 'ready' || state === 'exported') && ![...shown.map((p) => p.op), ...news].some((x) => inPeriod(x.at, period));
    const newTag = _jsx(Badge, { tone: "info", icon: Sparkles, children: t('purchases.new') });
    return (_jsxs(Layout, { section: "purchases", children: [_jsxs("div", { className: "flex flex-wrap items-end justify-between gap-x-6 gap-y-3", children: [_jsx("h1", { tabIndex: -1, children: t('purchases.title') }), _jsx(PeriodPicker, {})] }), _jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [_jsx("div", { role: "group", "aria-label": t('purchases.filters'), className: "flex flex-wrap gap-2", children: FILTERS.filter((f) => f !== 'exported' || state === f || count(f) > 0).map((f) => (_jsxs("button", { type: "button", "aria-pressed": state === f, onClick: () => setView({ state: f, reason: '' }), className: "min-h-9 rounded-full border border-border-strong bg-white px-3.5 text-[13px] font-medium tabular-nums aria-pressed:border-foreground aria-pressed:bg-accent aria-pressed:font-semibold max-md:min-h-11", children: [t(`purchases.${f}`), " ", _jsx("b", { children: number(count(f)) })] }, f))) }), _jsxs(Select, { id: "list-fleet", label: t('period.fleet'), hideLabel: true, className: "max-md:w-full md:ml-auto", value: fleetId, onChange: (e) => setView({ fleetId: e.target.value, reason: '' }), children: [_jsx("option", { value: "", children: t('period.allFleets') }), fleets.map((f) => (_jsx("option", { value: f.id, children: f.name }, f.id)))] })] }), state === 'review' && reasons.size > 0 && (_jsx(Reasons, { reasons: reasons, chosen: reason, onChoose: (r) => setView({ reason: r }) })), (state === 'documents' || state === 'charge' || ((state === 'ready' || state === 'exported') && shown.length > 0)) && (_jsxs("div", { className: "flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-xl border bg-card px-4 py-3", children: [_jsxs("p", { className: "flex-[1_1_320px]", children: [_jsx("b", { className: "font-semibold", children: t(`purchases.next.${state}`) }), ' ', _jsx("span", { className: "text-muted-foreground", children: t(`purchases.next.${state}Text`) })] }), state === 'ready' && _jsx(Button, { onClick: () => go('admin/contabilidad'), children: t('closing.download') }), state === 'exported' && _jsx(Button, { variant: "secondary", onClick: () => go('admin/contabilidad'), children: t('exports.see') })] })), noneInside && _jsx(NoData, {}), outside && _jsx("p", { className: "text-subtle-foreground", children: t('purchases.always') }), news.length + shown.length === 0 ? (!noneInside && _jsx("p", { className: "py-6", children: t('purchases.none') })) : (_jsxs("table", { className: "w-full border-collapse max-md:block", children: [_jsx("thead", { className: "max-md:hidden", children: _jsxs("tr", { className: "border-b text-left text-xs text-muted-foreground", children: [_jsx("th", { className: "p-3 font-semibold", children: t('purchases.purchase') }), _jsx("th", { className: "p-3 font-semibold", children: t('purchases.vehicle') }), _jsx("th", { className: "p-3 text-right font-semibold", children: t('purchases.amount') }), _jsx("th", { className: "w-[34%] p-3 font-semibold", children: t('purchases.state') })] }) }), _jsxs("tbody", { className: "max-md:grid max-md:gap-2", children: [news.map((r) => (_jsx(Row, { id: r.id, date: day(r.at), tag: newTag, plate: model.look.vehicles.get(r.vehicleId)?.plate, driver: driverName(model.data.assignments, r.driverId), station: model.look.sites.get(r.siteId)?.name ?? r.siteId, amount: r.amount, badge: _jsx(RequestBadges, { request: r }), note: r.decision.findings.filter((f) => f.action === 'reject').map((f) => findingTitle(t, f)).join('. ') }, r.id))), shown.slice(0, limit).map((p) => {
                                const { op } = p;
                                const vehicle = p.settled.vehicleId ? model.look.vehicles.get(p.settled.vehicleId) : null;
                                return (_jsx(Row, { id: op.id, date: dayHour(op.at), tag: p.stage && newTag, plate: vehicle?.plate, driver: op.request ? driverName(model.data.assignments, op.request.driverId) : t('driver.card', { id: op.cardId }), station: model.look.sites.get(op.siteId)?.name ?? op.siteId, amount: p.amount, badge: _jsx(StateBadge, { state: p.state }), note: [
                                        ...(p.stage ? [t('payment.tag')] : []),
                                        ...notesOf(p).map((r) => t(`reason.${r}`)),
                                        ...(p.state !== 'exported' && p.exported ? [t('exports.before')] : []),
                                        ...((p.state === 'ready' || p.state === 'exported') && p.settled.answers.length ? [t('detail.resolved')] : []),
                                        ...(work.reviewed.includes(op.id) ? [t('detail.reviewed')] : []),
                                    ].join('. '), action: state === 'documents' ? _jsx(AskReceipt, { purchase: p }) : undefined }, op.id));
                            })] })] })), shown.length > limit && (_jsx(Button, { variant: "secondary", className: "justify-self-center", onClick: () => setLimit(limit + PAGE), children: t('app.more') }))] }));
}
export const driverName = (assignments, id) => assignments.find((a) => a.driverId === id)?.driverName ?? id;
function Row(props) {
    const path = `admin/cargas/${encodeURIComponent(props.id)}`;
    const sub = 'text-[13px] text-subtle-foreground';
    const cell = 'md:h-16 md:px-3 md:py-2.5';
    return (_jsxs("tr", { onClick: () => go(path), className: "cursor-pointer hover:bg-accent max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-3 max-md:gap-y-2 max-md:rounded-xl max-md:border max-md:px-4 max-md:py-3.5 md:border-b", children: [_jsxs("td", { className: cell, children: [_jsx("a", { href: href(path), className: cn(linkStyle, 'mr-2'), onClick: (e) => e.stopPropagation(), children: requestName(props.id) }), props.tag, _jsx("div", { className: cn(sub, 'tabular-nums'), children: props.date })] }), _jsxs("td", { className: cn(cell, 'max-md:order-3 max-md:col-span-2'), children: [props.plate && _jsx(Plate, { children: props.plate }), " ", props.driver, _jsx("div", { className: sub, children: props.station })] }), _jsx("td", { className: cn(cell, 'text-right whitespace-nowrap tabular-nums max-md:font-semibold'), children: money(props.amount) }), _jsxs("td", { className: cn(cell, 'max-md:order-4 max-md:col-span-2'), children: [props.badge, props.note && _jsx("div", { className: cn(sub, 'mt-0.5'), children: props.note }), props.action && _jsx("div", { className: "mt-1.5", children: props.action })] })] }));
}
function Reasons(props) {
    const { t } = useTranslation();
    const list = [...props.reasons].sort((a, b) => b[1] - a[1]);
    return (_jsxs(Card, { className: "grid gap-2 px-5 py-4", children: [_jsxs("div", { className: "flex flex-wrap items-center justify-between gap-x-4", children: [_jsx("h2", { children: t('purchases.why') }), props.chosen ? (_jsx(LinkButton, { onClick: () => props.onChoose(''), children: t('purchases.whyAll') })) : (_jsx("span", { className: "py-1 text-subtle-foreground", children: t('purchases.whyText') }))] }), _jsx("div", { className: "grid gap-x-8 gap-y-1 sm:grid-cols-2", children: list.map(([reason, n]) => (_jsxs("button", { type: "button", "aria-pressed": props.chosen === reason, onClick: () => props.onChoose(props.chosen === reason ? '' : reason), className: "-mx-2 grid min-h-11 grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 rounded-md p-2 text-left hover:bg-accent aria-pressed:bg-accent aria-pressed:font-semibold aria-pressed:ring-1 aria-pressed:ring-foreground", children: [_jsxs("span", { className: "flex items-center gap-1.5", children: [props.chosen === reason && _jsx(Check, { className: "size-4", "aria-hidden": true }), t(`reason.${reason}`)] }), _jsx("b", { className: "tabular-nums", children: number(n) }), _jsx("span", { className: "col-span-2 h-2 overflow-hidden rounded bg-muted", children: _jsx("span", { className: "block h-full rounded bg-chart-1", style: { width: `${(n / list[0][1]) * 100}%` } }) })] }, reason))) })] }));
}
