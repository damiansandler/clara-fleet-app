import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { findingTitle } from '@/components/finding-text';
import { reasonText } from '@/components/ReasonPicker';
import { daysWaiting, mostUrgent, notesOf, waitsFor } from '@/closing/pending';
import { Button, Dialog, InfoTip, LinkButton, Plate, Select } from '@/components/ui';
import { vehiclesOf } from '@/data/model';
import { round2 } from '@/data/operations';
import { cn } from '@/lib/cn';
import { capital, dayHour, money, number, requestName, word } from '@/lib/format';
import { go, href } from '@/lib/router';
import { spending } from '@/metrics/spending';
import { tanks } from '@/metrics/tanks';
import { stageOf } from '@/rules/exception';
import { Layout } from './Layout';
import { driverName } from './Purchases';
import { NoData } from './NoData';
import { PeriodPicker } from './PeriodPicker';
import { SpendingByFleet } from './SpendingByFleet';
import { SpendingOverTime } from './SpendingOverTime';
const group = 'grid gap-4 md:rounded-2xl md:border md:bg-card md:p-5 md:shadow-card max-md:border-t max-md:border-border-strong max-md:pt-6';
export function Dashboard() {
    const { t } = useTranslation();
    return (_jsxs(Layout, { section: "dashboard", children: [_jsxs("div", { children: [_jsx("h1", { tabIndex: -1, children: t('nav.dashboard') }), _jsx("p", { className: "text-subtle-foreground", children: t('dashboard.intro') })] }), _jsx(ToDo, {}), _jsx(Summary, {})] }));
}
function ToDo() {
    const { t } = useTranslation();
    const { model, work, setView } = useApp();
    const [showTanks, setShowTanks] = useState(false);
    const all = useMemo(() => tanks(model.data), [model.data]);
    const wrong = all.filter((x) => x.problem);
    const asked = work.requests.filter((r) => stageOf(r) === 'asked');
    const of = (state) => model.purchases.filter((p) => p.state === state);
    const review = of('review');
    const waiting = model.purchases.filter((p) => waitsFor(p) === 'documents');
    const charge = model.purchases.filter((p) => waitsFor(p) === 'charge');
    const ready = of('ready');
    const total = (list) => money(round2(list.reduce((s, p) => s + p.amount, 0)));
    const open = (state) => {
        setView({ state, reason: '', fleetId: '' });
        go('admin/cargas');
    };
    // With a single request there is nothing to choose: it opens straight away.
    const openAsked = () => (asked.length === 1 ? go(`admin/cargas/${encodeURIComponent(asked[0].id)}`) : open('all'));
    const tile = (name, count, amount, note, onClick, urgent = false) => (_jsxs("button", { type: "button", onClick: onClick, className: cn('grid content-start gap-1 rounded-xl border bg-card p-4 text-left tabular-nums transition-colors hover:border-input', urgent && 'border-warning bg-warning-bg'), children: [_jsx("span", { className: "font-semibold", children: name }), _jsx("span", { className: "text-[28px]/[34px] font-bold", children: count }), amount && _jsx("b", { className: "text-[15px] font-semibold", children: amount }), _jsx("span", { className: "text-[13px] text-subtle-foreground", children: note })] }));
    return (_jsxs("section", { className: group, children: [_jsxs("h2", { className: "flex items-center gap-0.5", children: [t('dashboard.todo'), _jsx(InfoTip, { what: t('dashboard.todo'), children: t('dashboard.todoInfo') })] }), _jsxs("div", { className: cn('grid gap-3 sm:grid-cols-2', all.length ? 'lg:grid-cols-4' : 'lg:grid-cols-3'), children: [tile(t('dashboard.asked'), number(asked.length), asked.length ? money(round2(asked.reduce((s, r) => s + r.amount, 0))) : '', t(asked.length ? 'dashboard.askedNote' : 'dashboard.askedNone'), openAsked, asked.length > 0), tile(t('dashboard.review'), number(review.length), total(review), t('dashboard.reviewText'), () => open('review')), tile(t('dashboard.documents'), number(waiting.length), total(waiting), charge.length ? t('dashboard.alsoCharge', { count: charge.length, n: number(charge.length) }) : t(waiting.length ? 'dashboard.documentsText' : 'dashboard.waitingNone'), () => open('documents')), all.length > 0 &&
                        tile(t('dashboard.tanks'), wrong.length ? number(wrong.length) : t('dashboard.tanksNone'), '', t(wrong.length ? 'dashboard.tanksSee' : 'dashboard.tanksOk'), () => setShowTanks(true))] }), _jsx(MostUrgent, { onAll: () => open('review') }), _jsxs("div", { className: "flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-xl border bg-card px-4 py-2 tabular-nums", children: [_jsxs("p", { className: "flex flex-wrap items-baseline gap-x-3", children: [_jsx("span", { className: "font-semibold", children: t('dashboard.readyTitle') }), _jsx("span", { className: "text-xl font-bold", children: number(ready.length) }), _jsx("b", { className: "text-[15px] font-semibold", children: total(ready) })] }), _jsx(Button, { variant: "secondary", size: "small", onClick: () => go('admin/contabilidad'), children: t('dashboard.readyGo') })] }), _jsxs(Dialog, { open: showTanks, onClose: () => setShowTanks(false), title: t('dashboard.tanks'), closable: true, children: [_jsx("p", { className: "text-subtle-foreground", children: t('dashboard.tanksText') }), (wrong.length ? wrong : all).map((x) => (_jsx(TankCount, { tank: x }, x.siteId)))] })] }));
}
const URGENT = 5;
const KIND = {
    authorize: 'bg-warning text-white',
    papers: 'bg-info-bg text-info',
    vehicle: 'bg-neutral-bg text-neutral',
    card: 'bg-neutral-bg text-neutral',
};
/** The first ones to solve: whoever is waiting at a station and then the oldest purchases to review. */
function MostUrgent({ onAll }) {
    const { t } = useTranslation();
    const { model, work } = useApp();
    const { vehicles } = model.look;
    const reviewing = model.purchases.filter((p) => p.state === 'review').length;
    const list = mostUrgent(model, work.requests, URGENT).map((x) => {
        if (x.kind === 'authorize') {
            const r = x.request;
            return {
                id: r.id,
                kind: x.kind,
                why: r.decision.findings.filter((f) => f.action === 'reject').map((f) => findingTitle(t, f)).join('. '),
                said: r.asked ? t('exception.driverReason', { reason: reasonText(t, r.asked.reason) }) : '',
                since: t('dashboard.atStation'),
                plate: vehicles.get(r.vehicleId)?.plate,
                driver: driverName(model.data.assignments, r.driverId),
                amount: r.amount,
            };
        }
        const { op, settled, amount } = x.purchase;
        const days = daysWaiting(op.at, model.closing);
        return {
            id: op.id,
            kind: x.kind,
            why: notesOf(x.purchase).map((r) => t(`reason.${r}`)).join('. '),
            said: '',
            since: days ? t('dashboard.ago', { count: days, n: number(days) }) : t('closing.today'),
            plate: settled.vehicleId ? vehicles.get(settled.vehicleId)?.plate : undefined,
            driver: op.request ? driverName(model.data.assignments, op.request.driverId) : t('driver.card', { id: op.cardId }),
            amount,
        };
    });
    if (!list.length)
        return null;
    const sub = 'text-[13px] text-subtle-foreground';
    return (_jsxs("div", { className: "rounded-xl border bg-card tabular-nums", children: [_jsxs("div", { className: "flex flex-wrap items-baseline justify-between gap-x-6 px-4 pt-2.5 pb-1", children: [_jsxs("h3", { className: "font-semibold", children: [t('dashboard.urgent'), " ", _jsx("span", { className: cn(sub, 'font-normal'), children: t('dashboard.urgentText') })] }), reviewing > 0 && _jsx(LinkButton, { onClick: onAll, children: t('dashboard.urgentAll', { count: reviewing, n: number(reviewing) }) })] }), _jsx("ul", { children: list.map((x) => (_jsxs("li", { className: cn('grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 border-t px-4 py-1 last:rounded-b-xl max-lg:py-2.5 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1.2fr)_90px_90px_84px]', x.kind === 'authorize' && 'bg-warning-bg'), children: [_jsxs("span", { className: "font-medium", children: [_jsx("span", { className: cn('mr-2 inline-block rounded-full px-2 py-0.5 text-xs font-semibold lg:w-24 lg:text-center', KIND[x.kind]), children: t(`dashboard.kind.${x.kind}`) }), x.why, " ", _jsx("span", { className: cn(sub, 'font-normal whitespace-nowrap'), children: requestName(x.id) }), x.said && _jsx("span", { className: "block font-normal lg:pl-26", children: x.said })] }), _jsxs("span", { className: cn(sub, 'flex items-center gap-2 max-lg:col-start-1 max-lg:row-start-2'), children: [x.plate && _jsx(Plate, { children: x.plate }), " ", x.driver] }), _jsx("span", { className: cn(sub, 'max-lg:col-start-1 max-lg:row-start-3', x.kind === 'authorize' && 'font-semibold text-warning'), children: x.since }), _jsx("span", { className: "text-right font-semibold whitespace-nowrap max-lg:col-start-2 max-lg:row-start-1", children: money(x.amount) }), _jsx("a", { href: href(`admin/cargas/${encodeURIComponent(x.id)}?desde=dashboard`), "aria-label": t('dashboard.checkOf', { id: requestName(x.id) }), className: "inline-flex min-h-8 items-center justify-center rounded-md border border-link bg-secondary px-3 text-[13px] font-semibold text-secondary-foreground hover:bg-accent max-lg:col-start-2 max-lg:row-span-2 max-lg:row-start-2 max-lg:min-h-11 max-lg:justify-self-end", children: t('dashboard.check') })] }, x.id))) })] }));
}
function TankCount({ tank }) {
    const { t } = useTranslation();
    const row = (name, value, strong = false) => (_jsxs("div", { className: cn('flex justify-between gap-4 border-t py-2', strong && 'font-semibold'), children: [_jsx("dt", { children: name }), _jsx("dd", { children: t('units.liters', { n: number(value) }) })] }));
    return (_jsxs("section", { className: "grid gap-2", children: [_jsx("h3", { className: "font-semibold", children: tank.name }), _jsxs("dl", { className: "tabular-nums", children: [row(t('dashboard.tankHad'), tank.had), row(t('dashboard.tankIn'), tank.in), row(t('dashboard.tankOut'), tank.out), row(t('dashboard.tankExpected'), tank.expected, true), row(t('dashboard.tankMeasured', { date: dayHour(tank.readingAt) }), tank.measured, true), row(t(tank.missing >= 0 ? 'dashboard.tankMissing' : 'dashboard.tankExtra'), Math.abs(tank.missing), true)] }), tank.tolerance != null && (_jsx("p", { className: "text-subtle-foreground", children: t('dashboard.tankTolerance', { n: number(tank.tolerance) }) }))] }));
}
function Summary() {
    const { t } = useTranslation();
    const { model, view, setView } = useApp();
    const operations = useMemo(() => model.purchases.map((p) => p.op), [model]);
    const vehicleOf = useMemo(() => vehiclesOf(model.purchases), [model]);
    const data = useMemo(() => spending(model.data, operations, vehicleOf, view.period, view.summaryFleet, model.period), [model, operations, vehicleOf, view.period, view.summaryFleet]);
    const fleets = model.data.fleets.filter((f) => operations.some((o) => o.fleetId === f.id));
    return (_jsxs("section", { className: group, children: [_jsxs("div", { className: "flex flex-wrap items-start justify-between gap-x-6 gap-y-3", children: [_jsx("h2", { className: "pt-1", children: t('dashboard.summary') }), _jsxs("div", { className: "flex flex-wrap items-start gap-2 max-md:w-full", children: [_jsxs(Select, { id: "summary-fleet", label: t('period.fleet'), className: "max-md:w-full", value: view.summaryFleet, onChange: (e) => setView({ summaryFleet: e.target.value }), children: [_jsx("option", { value: "", children: t('period.allFleets') }), fleets.map((f) => (_jsx("option", { value: f.id, children: f.name }, f.id)))] }), _jsx(PeriodPicker, {})] })] }), data.charged === 0 ? (_jsx(NoData, {})) : (_jsxs(_Fragment, { children: [_jsx(Metrics, { data: data }), _jsxs("div", { className: "grid items-start gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]", children: [_jsx(SpendingOverTime, { data: data, period: view.period }), _jsx(SpendingByFleet, { all: data })] })] }))] }));
}
function Metrics({ data }) {
    const { t } = useTranslation();
    const missing = data.purchases - data.charged;
    const metric = (title, info, children) => (_jsxs("div", { className: "grid content-start gap-1 px-5 py-3 tabular-nums", children: [_jsxs("span", { className: "flex items-center gap-0.5 text-[13px] font-medium text-muted-foreground", children: [title, _jsx(InfoTip, { what: title, children: info })] }), children] }));
    return (_jsxs("div", { className: "grid rounded-xl border max-md:divide-y md:grid-cols-[1fr_1.45fr_1fr] md:divide-x md:py-2", children: [metric(t('dashboard.spend'), _jsxs(_Fragment, { children: [_jsx("p", { children: t('dashboard.spendInfo') }), missing > 0 && _jsx("p", { children: t('dashboard.spendMissing', { count: missing, n: number(missing) }) }), data.shop > 0 && _jsx("p", { children: t('dashboard.spendShop', { amount: money(data.shop) }) })] }), _jsxs(_Fragment, { children: [_jsx("span", { className: "text-2xl font-bold", children: money(data.total) }), _jsx("span", { className: "text-subtle-foreground", children: t('dashboard.charged', { count: data.charged, n: number(data.charged) }) })] })), metric(t('dashboard.price'), _jsx("p", { children: t('dashboard.priceInfo', { count: data.pricedPurchases, n: number(data.pricedPurchases) }) }), data.prices.length ? (_jsx("span", { className: "flex flex-wrap gap-x-6 gap-y-2", children: data.prices.map((p) => (_jsxs("span", { className: "grid", children: [_jsx("b", { className: "text-xl font-bold", children: money(p.perLiter) }), _jsx("span", { className: "text-subtle-foreground", children: capital(word('fuel', p.fuel)) })] }, p.fuel))) })) : (_jsx("span", { children: t('dashboard.noPrice') }))), metric(t('dashboard.vehicles'), _jsxs(_Fragment, { children: [_jsx("p", { children: t('dashboard.vehiclesInfo') }), data.yardVehicles > 0 && _jsx("p", { children: t('dashboard.yard', { count: data.yardVehicles, n: number(data.yardVehicles) }) })] }), _jsx("span", { className: "text-2xl font-bold", children: t('dashboard.vehiclesOf', { n: number(data.vehiclesWithPurchases), total: number(data.vehiclesInUse) }) }))] }));
}
