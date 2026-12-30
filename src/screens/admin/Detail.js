import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Ban, Check, CheckCheck, Clock, CreditCard, Eye, FileText, Hand, Minus, Smartphone, TriangleAlert, } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { BackLink } from '@/components/BackLink';
import { findingText, findingTitle } from '@/components/finding-text';
import { ReasonPicker, reasonText, useReason } from '@/components/ReasonPicker';
import { Ticket } from '@/components/Ticket';
import { Alert, Badge, Button, Card, Dialog, InfoTip, linkStyle, LinkButton, Simulated } from '@/components/ui';
import { netCharge } from '@/data/operations';
import { cn } from '@/lib/cn';
import { day, dayHour, list, money, number, requestName, word } from '@/lib/format';
import { href, useRoute, withReturn } from '@/lib/router';
import { fuelItems } from '@/rules/prices';
import { pathOf } from '@/closing/path';
import { admitsException, canPay, stageOf } from '@/rules/exception';
import { Layout } from './Layout';
import { LimitDialog } from './LimitDialog';
import { RequestBadges, StateBadge } from '@/components/state-badge';
import { driverName } from './Purchases';
import { AskReceipt } from './AskReceipt';
import { GiveBack } from './GiveBack';
import { Resolve } from './Resolve';
export function Detail({ id }) {
    const { t } = useTranslation();
    const { model, work } = useApp();
    const { query } = useRoute();
    const of = encodeURIComponent(query.get('de') ?? '');
    const [back, name] = {
        dashboard: ['admin', 'detail.backDashboard'],
        vehiculo: [`admin/vehiculos/${of}`, 'detail.backVehicle'],
        conductor: [`admin/conductores?conductor=${of}`, 'detail.backDriver'],
        tarjeta: [`admin/tarjetas/${of}`, 'detail.backCard'],
        estacion: [`admin/estaciones/${of}`, 'detail.backStation'],
    }[query.get('desde') ?? ''] ?? ['admin/cargas', 'detail.back'];
    const request = work.requests.find((r) => r.id === id);
    const purchase = model.byId.get(id);
    return (_jsxs(Layout, { section: "purchases", children: [_jsx(BackLink, { path: back, name: t(name) }), purchase ? _jsx(HistoryDetail, { purchase: purchase, request: request }) : request ? _jsx(NewDetail, { request: request }) : _jsx("p", { children: t('detail.missing') })] }));
}
/** A name in the heading that opens its own page, and comes back to this purchase. */
const To = ({ path, children }) => (_jsx("a", { href: href(withReturn(path)), className: linkStyle, children: children }));
const toVehicle = (v) => v && _jsxs(To, { path: `admin/vehiculos/${encodeURIComponent(v.id)}`, children: [v.model, " ", v.plate] });
const toDriver = (id, name) => _jsx(To, { path: `admin/conductores?conductor=${encodeURIComponent(id)}`, children: name });
const toCard = (id, name) => _jsx(To, { path: `admin/tarjetas/${encodeURIComponent(id)}`, children: name });
const toStation = (id, name) => name ? _jsx(To, { path: `admin/estaciones/${encodeURIComponent(id)}`, children: name }) : id;
const Heading = ({ id, about, badge }) => (_jsxs("div", { className: "-mt-5 flex flex-wrap items-start justify-between gap-3", children: [_jsxs("div", { children: [_jsx("h1", { tabIndex: -1, children: requestName(id) }), _jsx("ul", { className: "flex flex-wrap items-center gap-x-2 text-subtle-foreground", children: about.filter(Boolean).map((x, i) => (_jsxs("li", { className: "flex items-center gap-x-2", children: [i > 0 && _jsx("span", { "aria-hidden": true, children: "\u00B7" }), x] }, i))) })] }), badge] }));
const columns = 'grid items-start gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]';
const TILE = {
    success: 'bg-success-bg text-success',
    warning: 'bg-warning-bg text-warning',
    destructive: 'bg-destructive-bg text-destructive',
    info: 'bg-info-bg text-info',
    neutral: 'bg-neutral-bg text-neutral',
};
function Step(props) {
    const Icon = props.icon;
    return (_jsxs("li", { className: "group relative grid grid-cols-[32px_minmax(0,1fr)_auto] gap-x-3 gap-y-1 pb-5 last:pb-0", children: [_jsx("span", { "aria-hidden": true, className: "absolute top-8 bottom-0 left-[15.5px] w-px bg-border-strong group-last:hidden" }), _jsx("span", { className: cn('row-span-3 grid size-8 place-items-center rounded-md', TILE[props.tone]), children: _jsx(Icon, { className: "size-[18px]", strokeWidth: 1.5, "aria-hidden": true }) }), _jsx("h3", { className: "flex items-center gap-0.5 font-semibold", children: props.title }), props.amount != null && _jsx("span", { className: "font-semibold tabular-nums", children: money(props.amount) }), props.text && _jsx("div", { className: "col-span-2 col-start-2 text-[13px] text-subtle-foreground tabular-nums", children: props.text }), props.children && _jsx("div", { className: "col-span-2 col-start-2 mt-1", children: props.children })] }));
}
function RuleLink({ code, fleetId, from }) {
    const { t } = useTranslation();
    const query = new URLSearchParams({ flota: fleetId, regla: code, carga: from });
    return (_jsx("a", { href: href(`admin/reglas?${query}`), className: cn(linkStyle, 'justify-self-start'), "aria-label": t('detail.seeRuleOf', { rule: t(`rules.name.${code}`) }), children: t('detail.seeRule') }));
}
function Findings(props) {
    const { t } = useTranslation();
    return (_jsx(Alert, { tone: props.tone, children: props.findings.map((f) => (_jsxs("div", { className: "grid gap-0.5", children: [_jsx("b", { className: "font-semibold", children: findingTitle(t, f) }), _jsxs("p", { children: [f.action === 'reject' && props.lead ? `${props.lead} ` : '', findingText(t, f)] }), _jsx(RuleLink, { code: f.code, fleetId: props.fleetId, from: props.from })] }, f.code))) }));
}
/** `request`: if it was made in the demo, with what the app and the Admin answered. Its charge and papers are simulated. */
function HistoryDetail({ purchase, request: made }) {
    const { t } = useTranslation();
    const { model, simulatePayment } = useApp();
    const [ticket, setTicket] = useState(false);
    const { op, labels, overcharge } = purchase;
    const { settled } = purchase;
    const vehicle = settled.vehicleId ? model.look.vehicles.get(settled.vehicleId) : undefined;
    const fleetName = (id) => model.data.fleets.find((f) => f.id === id)?.name ?? id;
    const request = op.request;
    const late = request && op.authorization && Date.parse(request.availableAt) > Date.parse(op.authorization.at);
    // Whether there was a request is already said in its own step.
    const facts = made ? [] : purchase.review.findings.filter((f) => f.code !== 'no-request' && f.code !== 'late-request');
    const lead = op.reversal ? t('detail.cancelledAfter') : op.clearing ? t('detail.paidAnyway') : t('detail.approvedAnyway');
    const declined = op.authorization && !op.authorization.approved;
    const solved = (questions) => settled.answers.some((r) => questions.includes(r.question)) && !settled.open.some((q) => questions.includes(q));
    const requestStep = request ? (_jsx(Step, { tone: "info", icon: Smartphone, title: t('detail.request'), amount: request.amount, text: [
            dayHour(request.at),
            word('channel', request.channel),
            t('detail.requestText', { liters: number(request.liters), fuel: word('fuel', request.fuel) }),
            made?.odometer != null && t('detail.odometer', { n: number(made.odometer, 0) }),
        ]
            .filter(Boolean)
            .join(' · '), children: late && (_jsx(Alert, { tone: "warning", title: t('detail.lateTitle', { date: dayHour(request.availableAt) }), children: _jsx("p", { children: t('detail.lateText') }) })) }, "request")) : (_jsx(Step, { tone: "warning", icon: TriangleAlert, title: t('detail.noRequest'), text: t('detail.noRequestText') }, "request"));
    const authorizationStep = op.authorization && (_jsx(Step, { tone: declined ? 'neutral' : facts.length ? 'warning' : 'success', icon: declined ? Minus : facts.length ? TriangleAlert : Check, title: t(declined ? 'detail.declined' : facts.length ? 'detail.authorizedWarn' : 'detail.authorized'), amount: op.authorization.amount, text: dayHour(op.authorization.at), children: facts.length > 0 && (_jsx(Findings, { findings: facts, tone: "warning", fleetId: op.fleetId, from: op.id, lead: declined ? '' : lead })) }, "authorization"));
    const pendingStep = (name) => (_jsx(Step, { tone: "neutral", icon: Clock, title: _jsx(Term, { name: name }), text: t('detail.pending') }, name));
    /** What was simulated says so in its own line */
    const when = (at) => (made ? `${t('payment.mark')} · ${dayHour(at)}` : dayHour(at));
    const receiptStep = () => op.receipt ? (_jsxs(Step, { tone: "info", icon: FileText, title: _jsx(Term, { name: "receipt" }), amount: op.receipt.amount, text: [
            when(op.receipt.at),
            op.receipt.availableAt !== op.receipt.at && t('detail.arrived', { date: dayHour(op.receipt.availableAt) }),
            t('units.liters', { n: number(op.receipt.liters) }),
            op.receipt.plate ? t('detail.plate', { plate: op.receipt.plate }) : t('detail.noPlate'),
        ]
            .filter(Boolean)
            .join(' · '), children: [_jsx(LinkButton, { onClick: () => setTicket(true), children: t('ticket.see') }), overcharge && (_jsxs(Alert, { tone: "warning", title: t('price.title'), children: [_jsx("p", { children: t('price.text', {
                            paid: money(overcharge.paid),
                            agreed: money(overcharge.agreed),
                            amount: money(overcharge.amount),
                        }) }), _jsx(RuleLink, { code: "price", fleetId: op.fleetId, from: op.id })] }))] }, "receipt")) : (pendingStep('receipt'));
    const step = (s, i) => {
        if (s.kind === 'request')
            return requestStep;
        if (s.kind === 'authorization')
            return made ? _jsx(DecisionSteps, { request: made }, "decision") : authorizationStep;
        if (s.kind === 'reversal')
            return _jsx(Step, { tone: "neutral", icon: Minus, title: t('detail.cancelled'), text: dayHour(s.at) }, "reversal");
        if (s.kind === 'receipt')
            return receiptStep();
        if (s.kind === 'adjustment') {
            return _jsx(Step, { tone: "info", icon: CreditCard, title: t('detail.adjustment'), amount: s.amount, text: dayHour(s.at) }, `adjustment-${i}`);
        }
        if (s.kind === 'invoice') {
            if (!op.invoice)
                return pendingStep('invoice');
            return _jsx(Step, { tone: "info", icon: FileText, title: _jsx(Term, { name: "invoice" }), amount: op.invoice.amount, text: when(op.invoice.at) }, "invoice");
        }
        if (!op.clearing)
            return pendingStep('charge');
        return (_jsx(Step, { tone: "info", icon: CreditCard, title: _jsx(Term, { name: "charge" }), amount: op.clearing.amount, text: [when(op.clearing.at), op.clearing.deliveries > 1 && t('detail.twice')].filter(Boolean).join(' · ') }, "charge"));
    };
    return (_jsxs(_Fragment, { children: [_jsx(Heading, { id: op.id, about: [
                    toVehicle(vehicle) ?? t('detail.noVehicle'),
                    request && toDriver(request.driverId, driverName(model.data.assignments, request.driverId)),
                    toCard(op.cardId, t('driver.card', { id: op.cardId })),
                    toStation(op.siteId, model.look.sites.get(op.siteId)?.name),
                    fleetName(op.fleetId),
                ], badge: _jsx(StateBadge, { state: purchase.state }) }), _jsx(NextToReview, { purchase: purchase }), _jsx(InFile, { purchase: purchase }), _jsxs("div", { className: columns, children: [_jsxs(Card, { className: "shadow-card", children: [_jsx("h2", { className: "mb-4", children: t('detail.path') }), _jsx("ol", { children: pathOf(op).map(step) }), made && (_jsxs("div", { className: "mt-4 grid justify-items-start gap-2 border-t pt-4", children: [made.noLocation && _jsx("p", { className: "text-[13px] text-subtle-foreground", children: t('detail.noLocation') }), _jsx(Simulated, { children: t('payment.done') }), purchase.state !== 'exported' && (_jsx(LinkButton, { onClick: () => simulatePayment(op.id, false), children: t('payment.undo') }))] }))] }), _jsxs("div", { className: "grid gap-4", children: [_jsxs(Card, { className: "divide-y shadow-card", children: [_jsxs("div", { className: "grid gap-2 pb-4", children: [_jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [_jsx("h2", { children: t('detail.papers') }), solved(PAPERS) ? _jsx(Solved, {}) : _jsx(PapersBadge, { labels: labels })] }), _jsx(PapersText, { purchase: purchase }), _jsx("div", { className: "empty:hidden", children: _jsx(AskReceipt, { purchase: purchase }) }), _jsx(Resolve, { purchase: purchase, questions: PAPERS })] }), _jsxs("div", { className: "grid gap-2 py-4 last:pb-0", children: [_jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [_jsx("h2", { children: t('detail.vehicle') }), solved(VEHICLE) ? (_jsx(Solved, {})) : labels.vehicle === 'confirmed' ? (_jsx(Badge, { tone: "success", icon: Check, children: t('detail.confirmed') })) : (_jsx(Badge, { tone: "warning", icon: Eye, children: t('detail.doubt') }))] }), _jsx(VehicleText, { purchase: purchase }), _jsx(Resolve, { purchase: purchase, questions: VEHICLE }), vehicle && vehicle.fleetId !== op.fleetId && (_jsx("p", { className: "text-subtle-foreground", children: t('detail.otherFleet', { fleet: fleetName(vehicle.fleetId) }) }))] }), labels.card && labels.papers !== 'void' && (_jsxs("div", { className: "grid gap-2 pt-4", children: [_jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [_jsx("h2", { children: t('detail.card') }), solved(CARD) ? _jsx(Solved, {}) : _jsx(Badge, { tone: "warning", icon: Eye, children: t('detail.cardOther') })] }), _jsx("p", { children: labels.card.owners.length > 0 && request
                                                    ? t('detail.cardText.other', { driver: driverName(model.data.assignments, request.driverId), owners: list(labels.card.owners), card: op.cardId })
                                                    : t('detail.cardText.none', { card: op.cardId }) }), _jsx(Resolve, { purchase: purchase, questions: CARD })] }))] }), purchase.state !== 'void' && _jsx(Compare, { purchase: purchase }), made && _jsx(RequestAlerts, { request: made })] })] }), _jsx(Dialog, { open: ticket, onClose: () => setTicket(false), title: t('ticket.title'), closable: true, children: _jsx(Ticket, { op: op, plate: vehicle?.plate }) })] }));
}
const PAPERS = ['repeated-invoice', 'amount', 'shop'];
const VEHICLE = ['vehicle'];
const CARD = ['card'];
function Solved() {
    const { t } = useTranslation();
    return _jsx(Badge, { tone: "success", icon: Check, children: t('detail.resolved') });
}
/** It's in a file of journal entries, or it was and came back to the list. */
function InFile({ purchase: { op, exported, state } }) {
    const { t } = useTranslation();
    if (!exported)
        return null;
    const now = state === 'exported';
    return (_jsxs(Alert, { tone: "info", title: t(now ? 'exports.inFile' : 'exports.before', { date: day(exported.at) }), children: [_jsx("p", { children: t(now ? 'exports.inFileText' : 'exports.beforeText', { file: exported.file }) }), now && _jsx("div", { className: "mt-2", children: _jsx(GiveBack, { n: exported.n, id: op.id }) })] }));
}
/** After answering, the way to the next one, without going back to the list. */
function NextToReview({ purchase }) {
    const { t } = useTranslation();
    const { model } = useApp();
    const from = useRoute().query.get('desde') === 'dashboard' ? '?desde=dashboard' : '';
    const pending = model.purchases.filter((p) => p.state === 'review');
    if (!purchase.settled.answers.length || purchase.state === 'review' || !pending.length)
        return null;
    const next = pending.find((p) => p.op.at > purchase.op.at) ?? pending[0];
    return (_jsx("a", { href: href(`admin/cargas/${encodeURIComponent(next.op.id)}${from}`), className: cn(linkStyle, '-mt-3 justify-self-start'), children: t('detail.next', { count: pending.length }) }));
}
/** The charge next to what each document says, to compare them at a glance. */
function Compare({ purchase }) {
    const { t } = useTranslation();
    const { work, setReviewed } = useApp();
    const { op } = purchase;
    const reviewed = work.reviewed.includes(op.id);
    // Once every question was answered there is nothing left to mark.
    const answered = purchase.settled.answers.length > 0 && !purchase.settled.open.length;
    const charged = netCharge(op);
    const row = (name, amount, note) => {
        const differs = amount != null && charged != null && Math.abs(amount - charged) >= 0.005;
        return (_jsxs("div", { className: "flex flex-wrap items-baseline justify-between gap-x-4 border-t py-2.5", children: [_jsxs("dt", { children: [name, note && _jsx("span", { className: "block text-[13px] text-subtle-foreground", children: note })] }), _jsx("dd", { className: cn('font-semibold tabular-nums', differs && 'text-destructive', amount == null && 'font-normal text-subtle-foreground'), children: amount == null ? t('detail.noData') : money(amount) })] }));
    };
    return (_jsxs(Card, { className: "grid gap-3 shadow-card", children: [_jsxs("h2", { className: "flex items-center gap-0.5", children: [t('detail.compare'), _jsx(InfoTip, { what: t('detail.compare'), children: t('detail.compareInfo') })] }), _jsxs("dl", { children: [row(t('detail.charge'), charged, op.adjustments.length ? t('detail.withAdjustment') : ''), row(t('detail.receipt'), op.receipt?.amount, op.receipt
                        ? [
                            t('units.liters', { n: number(op.receipt.liters) }),
                            op.receipt.plate ? t('detail.plate', { plate: op.receipt.plate }) : t('detail.noPlate'),
                        ].join(' · ')
                        : ''), row(t('detail.invoice'), op.invoice?.amount, '')] }), !answered && _jsxs("div", { className: "grid justify-items-start gap-1.5", children: [reviewed && (_jsxs("span", { className: "flex items-center gap-1.5 font-semibold text-success", children: [_jsx(CheckCheck, { className: "size-4", "aria-hidden": true }), t('detail.reviewed')] })), _jsx(Button, { variant: "secondary", size: "small", onClick: () => setReviewed(op.id, !reviewed), children: t(reviewed ? 'detail.unmarkReviewed' : 'detail.markReviewed') }), _jsx("p", { className: "text-[13px] text-subtle-foreground", children: t('detail.reviewedInfo') })] })] }));
}
function Term({ name }) {
    const { t } = useTranslation();
    const what = t(`detail.${name}`);
    return (_jsxs(_Fragment, { children: [what, _jsx(InfoTip, { what: what, children: t(`detail.what${name[0].toUpperCase()}${name.slice(1)}`) })] }));
}
function PapersBadge({ labels }) {
    const { t } = useTranslation();
    const { papers, papersReasons } = labels;
    // The amounts match: what is left is only who pays for what isn't fuel.
    if (papers === 'mismatch' && papersReasons.every((r) => r === 'shop')) {
        return _jsx(Badge, { tone: "warning", icon: Eye, children: t('detail.withShop') });
    }
    if (papers === 'mismatch' && papersReasons.every((r) => r === 'repeated-invoice')) {
        return _jsx(Badge, { tone: "warning", icon: Eye, children: t('reason.repeated-invoice') });
    }
    const look = {
        match: { tone: 'success', icon: Check },
        mismatch: { tone: 'destructive', icon: TriangleAlert },
        waiting: { tone: 'neutral', icon: Clock },
        void: { tone: 'neutral', icon: Minus },
    };
    return _jsx(Badge, { ...look[papers], children: t(`detail.${papers}`) });
}
function PapersText({ purchase: { op, labels } }) {
    const { t } = useTranslation();
    const text = (key, values) => t(`detail.papersText.${key}`, { ...values });
    if (labels.papers === 'match')
        return _jsx("p", { children: text(op.adjustments.length ? 'matchAdjusted' : 'match') });
    if (labels.papers === 'void')
        return _jsx("p", { children: text('void') });
    const shop = (op.receipt?.items ?? []).filter((i) => i.category && i.category !== 'fuel').map((i) => i.name);
    return (_jsxs(_Fragment, { children: [labels.papersReasons.map((r) => (_jsx("p", { children: r === 'amount'
                    ? text(labels.difference >= 0 ? 'amountMore' : 'amountLess', { amount: money(Math.abs(labels.difference)) })
                    : text(r, { list: list(labels.sharedWith), amount: money(labels.shopAmount), what: list(shop) }) }, r))), shop.length > 0 && _jsx(Ticket, { op: op })] }));
}
function VehicleText({ purchase: { op, labels } }) {
    const { t } = useTranslation();
    const { model, original } = useApp();
    const text = (key, values) => t(`detail.vehicleText.${key}`, { ...values });
    // As it was in the files: if the Admin puts it back in use, what happened that day doesn't change.
    const vehicle = labels.vehicleId ? original.look.vehicles.get(labels.vehicleId) : undefined;
    if (labels.vehicle === 'confirmed') {
        const { fuelNote } = labels;
        return (_jsxs(_Fragment, { children: [_jsx("p", { children: text('confirmed') }), fuelNote && _jsx(Alert, { tone: "info", children: text('fuelNote', { asked: word('fuel', fuelNote.asked), receipt: word('fuel', fuelNote.receipt) }) })] }));
    }
    const options = labels.candidates.map((c) => text('candidate', { plate: model.look.vehicles.get(c.vehicleId)?.plate ?? c.vehicleId, driver: c.driverName }));
    return labels.vehicleReasons.map((r) => {
        if (r === 'no-request') {
            return (_jsxs("p", { children: [text(r), " ", options.length > 0 && text('candidates', { list: options.join(` ${t('app.or')} `) })] }, r));
        }
        if (r === 'receipt-fuel') {
            return (_jsx(Alert, { tone: "destructive", title: text('receipt-fuelTitle'), children: _jsx("p", { children: text(r, { receipt: list(fuelItems(op).map((i) => i.name)), uses: word('fuel', vehicle?.fuel ?? '') }) }) }, r));
        }
        const since = r === 'retired' && vehicle?.retiredOn;
        return (_jsx("p", { children: text(since ? 'retiredSince' : r, {
                receipt: op.receipt?.plate,
                request: vehicle?.plate,
                day: day(op.at),
                since: since ? day(since) : '',
                asked: word('fuel', op.request?.fuel ?? ''),
                uses: word('fuel', vehicle?.fuel ?? ''),
            }) }, r));
    });
}
/** What the app answered on its own and, if there was one, what the Admin did after. */
function DecisionSteps({ request }) {
    const { t } = useTranslation();
    const of = (action) => request.decision.findings.filter((f) => f.action === action);
    const [reasons, alerts] = [of('reject'), of('warn')];
    const rejected = reasons.length > 0;
    return (_jsxs(_Fragment, { children: [_jsx(Step, { tone: rejected ? 'destructive' : 'success', icon: rejected ? Ban : Check, title: t(rejected ? 'detail.rejectedBefore' : 'detail.approvedBefore'), text: (rejected ? reasons : alerts).map((f) => findingTitle(t, f)).join('. ') || t('detail.allGood') }), request.asked && (_jsx(Step, { tone: "info", icon: Hand, title: t('detail.asked'), text: [dayHour(request.asked.at), reasonText(t, request.asked.reason)].join(' · ') })), request.answer && (_jsx(Step, { tone: request.answer.granted ? 'success' : 'destructive', icon: request.answer.granted ? Check : Ban, title: t(request.answer.granted ? 'exception.granted' : 'exception.denied'), text: [t('bar.admin'), dayHour(request.answer.at), reasonText(t, request.answer.reason)].join(' · ') }))] }));
}
function RequestAlerts({ request }) {
    const { t } = useTranslation();
    const { model } = useApp();
    const alerts = request.decision.findings.filter((f) => f.action === 'warn');
    if (!alerts.length)
        return null;
    return (_jsxs(Card, { className: "grid gap-3 shadow-card", children: [_jsxs("div", { children: [_jsx("h2", { children: t('detail.alerts') }), request.decision.outcome !== 'rejected' && _jsx("p", { className: "text-subtle-foreground", children: t('detail.alertsText') })] }), _jsx(Findings, { findings: alerts, tone: "warning", fleetId: model.look.cards.get(request.cardId)?.fleetId ?? '', from: request.id })] }));
}
function NewDetail({ request }) {
    const { t } = useTranslation();
    const { model, work, simulatePayment } = useApp();
    const [editing, setEditing] = useState(false);
    const card = model.look.cards.get(request.cardId);
    const vehicle = model.look.vehicles.get(request.vehicleId);
    const site = model.look.sites.get(request.siteId);
    const fleetId = card?.fleetId ?? '';
    const reasons = request.decision.findings.filter((f) => f.action === 'reject');
    const alerts = request.decision.findings.filter((f) => f.action === 'warn');
    const rejected = reasons.length > 0;
    const overLimit = reasons.find((f) => f.code === 'card-limit');
    const now = work.limits[request.cardId] ?? card?.limit;
    const stage = stageOf(request);
    const payable = canPay(request);
    return (_jsxs(_Fragment, { children: [_jsx(Heading, { id: request.id, about: [
                    t('detail.newRequest'),
                    toDriver(request.driverId, driverName(model.data.assignments, request.driverId)),
                    toVehicle(vehicle),
                    toCard(request.cardId, t('driver.card', { id: request.cardId })),
                    toStation(request.siteId, site?.name),
                    model.data.fleets.find((f) => f.id === fleetId)?.name ?? '',
                ], badge: _jsx(RequestBadges, { request: request }) }), _jsxs("div", { className: columns, children: [_jsxs(Card, { className: "shadow-card", children: [_jsx("h2", { className: "mb-4", children: t('detail.path') }), _jsxs("ol", { children: [_jsx(Step, { tone: "info", icon: Smartphone, title: t('detail.request'), amount: request.amount, text: [
                                            dayHour(request.at),
                                            site?.name ?? request.siteId,
                                            t('detail.requestText', { liters: number(request.liters), fuel: word('fuel', request.fuel) }),
                                            request.odometer != null && t('detail.odometer', { n: number(request.odometer, 0) }),
                                        ]
                                            .filter(Boolean)
                                            .join(' · ') }), _jsx(DecisionSteps, { request: request }), payable && (_jsx(Step, { tone: "neutral", icon: Clock, title: t('detail.docs'), text: t('detail.pending'), children: _jsxs("div", { className: "grid justify-items-start gap-2", children: [_jsx(Button, { onClick: () => {
                                                        simulatePayment(request.id, true);
                                                        // The button goes away, so the title takes its place for the keyboard.
                                                        document.querySelector('main h1')?.focus({ preventScroll: true });
                                                    }, children: t('payment.simulate') }), _jsx(Simulated, { children: t('payment.about') })] }) }))] }), request.noLocation && _jsx("p", { className: "mt-4 border-t pt-3 text-[13px] text-subtle-foreground", children: t('detail.noLocation') })] }), _jsxs("div", { className: "grid gap-4", children: [(stage === 'asked' || stage === 'rejected') && admitsException(request.decision) && _jsx(Exception, { request: request }), rejected && (_jsxs(Card, { className: "grid gap-3 shadow-card", children: [_jsx("h2", { children: t('detail.rejectReason') }), _jsx(Findings, { findings: reasons, tone: "destructive", fleetId: fleetId, from: request.id }), !admitsException(request.decision) && _jsx("p", { className: "text-subtle-foreground", children: t('exception.never') }), overLimit && card && (_jsxs("div", { children: [_jsx("p", { className: "text-subtle-foreground", children: now != null && now !== overLimit.limit ? t('detail.limitNow', { amount: money(now) }) : t('detail.limitHint') }), _jsx(LinkButton, { onClick: () => setEditing(true), children: t('detail.changeLimit') })] }))] })), _jsx(RequestAlerts, { request: request }), !rejected && !alerts.length && (_jsxs(Card, { className: "shadow-card", children: [_jsx("h2", { children: t('detail.nothing') }), _jsx("p", { className: "text-subtle-foreground", children: t('detail.nothingText') })] }))] })] }), _jsx(LimitDialog, { fleetId: fleetId, cardId: request.cardId, open: editing, onClose: () => setEditing(false) })] }));
}
/** Lets one request through, or doesn't, with a reason. Limits and rules stay the same. */
function Exception({ request }) {
    const { t } = useTranslation();
    const { model, answer } = useApp();
    const [granting, setGranting] = useState(null);
    const reason = useReason();
    const driver = driverName(model.data.assignments, request.driverId);
    const site = model.look.sites.get(request.siteId)?.name ?? request.siteId;
    const choose = (granted) => {
        reason.setCode('');
        setGranting(granted);
    };
    const confirm = () => {
        const why = reason.read();
        if (why && granting != null)
            answer(request.id, granting, why);
    };
    return (_jsxs(Card, { className: "grid gap-3 border-foreground shadow-card", children: [_jsx("h2", { children: t('exception.title') }), _jsxs("div", { children: [_jsx("p", { children: request.asked ? t('exception.askedBy', { driver, site }) : t('exception.notAsked') }), request.asked && _jsx("p", { children: t('exception.driverReason', { reason: reasonText(t, request.asked.reason) }) })] }), _jsx("p", { className: "text-[13px] text-subtle-foreground", children: t('exception.scope', { amount: money(request.amount), liters: number(request.liters) }) }), granting == null ? (_jsxs("div", { className: "flex flex-wrap gap-2", children: [_jsx(Button, { onClick: () => choose(true), children: t('exception.yes') }), request.asked && (_jsx(Button, { variant: "secondary", onClick: () => choose(false), children: t('exception.no') }))] })) : (_jsxs("div", { className: "grid gap-3", children: [_jsx("h3", { className: "font-semibold", children: t(granting ? 'exception.pickYes' : 'exception.pickNo') }), _jsx(ReasonPicker, { id: "exception-why", options: granting ? ['trip-ok', 'station-ok', 'called'] : ['other-station', 'not-justified', 'can-wait'], reason: reason }), _jsxs("div", { className: "flex flex-wrap gap-2", children: [_jsx(Button, { onClick: confirm, children: t(granting ? 'exception.yes' : 'exception.no') }), _jsx(Button, { variant: "secondary", onClick: () => setGranting(null), children: t('app.cancel') })] })] }))] }));
}
