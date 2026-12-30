import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Check, Send, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { invoiceFits } from '@/closing/resolve';
import { ReasonPicker, reasonText, useReason } from '@/components/ReasonPicker';
import { Badge, Button, LinkButton, Option, Simulated } from '@/components/ui';
import { VehicleSearch } from '@/components/VehicleSearch';
import { dayHour, list, money, number, requestName } from '@/lib/format';
import { isCardBlockedAt } from '@/rules/decide';
import { BlockDialog } from './ChangeDialog';
import { driverName } from './Purchases';
const OTHER = 'other-vehicle';
const IN_USE = 'still-in-use';
const NONE = 'none-of-them';
/** The questions of one label: those already answered, and the next one to ask. */
export function Resolve({ purchase, questions }) {
    const { settled, labels } = purchase;
    const next = settled.open.find((q) => questions.includes(q));
    return (_jsxs(_Fragment, { children: [settled.answers
                .filter((r) => questions.includes(r.question))
                .map((r) => (_jsx(Answered, { purchase: purchase, answer: r }, r.question))), next === 'repeated-invoice' ? (_jsx(AskInvoice, { purchase: purchase })) : next === 'vehicle' && labels.suggestion ? (_jsx(Suggested, { purchase: purchase, suggestion: labels.suggestion })) : (next && _jsx(Ask, { purchase: purchase, question: next }, next))] }));
}
function Answered({ purchase, answer }) {
    const { t } = useTranslation();
    const { model, work, reopen } = useApp();
    const { op, labels, settled } = purchase;
    const plate = (id) => model.look.vehicles.get(id)?.plate ?? id;
    const said = () => {
        if (answer.question === 'vehicle')
            return t('resolve.vehicle.done', { plate: plate(answer.vehicleId) });
        if (answer.question === 'repeated-invoice' && answer.choice === 'other') {
            const owner = labels.sharedWith.find((id) => model.byId.get(id)?.settled.answers.some((r) => r.question === 'repeated-invoice' && r.choice === 'mine'));
            return owner ? t('resolve.repeated-invoice.done-other', { id: owner }) : t('resolve.repeated-invoice.done-none');
        }
        const returned = answer.question === 'amount' && answer.choice === 'claim' && work.refunds.includes(op.id);
        return t(`resolve.${answer.question}.done-${returned ? 'returned' : answer.choice}`, {
            amount: money(Math.abs(settled.difference)),
            card: op.cardId,
            driver: driverName(model.data.assignments, op.request?.driverId ?? ''),
        });
    };
    // What the answer does, and what it doesn't: the documents are never touched.
    const effect = () => {
        if (answer.question !== 'vehicle')
            return '';
        const kept = !op.receipt ? '' : op.receipt.plate ? 'receiptKept' : 'receiptNoPlate';
        return [
            t('resolve.vehicle.goesTo', { plate: plate(answer.vehicleId) }),
            kept && t(`resolve.vehicle.${kept}`, { plate: op.receipt?.plate }),
            answer.stillInUse && t('resolve.vehicle.backInUse'),
        ].filter(Boolean).join(' ');
    };
    const more = effect();
    // What is in a file can't change behind it. The answer about an invoice is one for all the purchases that show it.
    const group = answer.question === 'repeated-invoice' ? [op.id, ...labels.sharedWith] : [op.id];
    const inFile = group.find((id) => model.byId.get(id)?.state === 'exported');
    return (_jsxs("div", { className: "grid gap-0.5 rounded-lg bg-muted px-4 py-3", children: [_jsx("b", { className: "font-semibold", children: said() }), more && _jsx("p", { children: more }), _jsx("p", { className: "text-[13px] text-subtle-foreground", children: t('resolve.record', { reason: reasonText(t, answer.reason), who: t('bar.admin'), date: dayHour(answer.at) }) }), answer.question === 'card' && answer.choice === 'wrong' && _jsx(OfferBlock, { cardId: op.cardId }), inFile ? (_jsx("p", { className: "text-[13px] text-subtle-foreground", children: t('exports.locked', { id: requestName(inFile) }) })) : (_jsx(LinkButton, { className: "justify-self-start", onClick: () => reopen(op.id, answer.question), children: t('resolve.undo') }))] }));
}
/** The card was used by somebody who shouldn't: the same action as in its own page. */
function OfferBlock({ cardId }) {
    const { t } = useTranslation();
    const { model } = useApp();
    const [open, setOpen] = useState(false);
    const card = model.look.cards.get(cardId);
    if (!card)
        return null;
    if (isCardBlockedAt(card, model.closing))
        return _jsx("p", { className: "font-medium", children: t('resolve.card.blocked', { card: cardId }) });
    return (_jsxs("div", { className: "my-1 grid justify-items-start gap-1.5", children: [_jsx("p", { children: t('resolve.card.offer', { card: cardId }) }), _jsx(Button, { variant: "secondary", size: "small", onClick: () => setOpen(true), children: t('change.block') }), _jsx(BlockDialog, { cardId: cardId, blocked: false, open: open, onClose: () => setOpen(false) })] }));
}
const REASONS = {
    vehicle: ['driver-confirmed', 'trip-log', 'data-error'],
    [`vehicle:${IN_USE}`]: ['data-error', 'driver-confirmed'],
    'repeated-invoice:mine': ['same-amount', 'station-confirmed'],
    'repeated-invoice:other': ['other-amount', 'station-confirmed'],
    'amount:claim': ['station-mistake', 'driver-confirmed'],
    'amount:accept': ['not-billed', 'small'],
    'shop:company': ['policy', 'trip-need'],
    'shop:driver': ['policy', 'personal'],
    'card:once': ['lent', 'called'],
    'card:assign': ['will-use', 'called'],
    'card:wrong': ['no-permission', 'called'],
};
/** The most likely vehicle, with its reason. Nothing changes until the Admin accepts it. */
function Suggested({ purchase, suggestion: s }) {
    const { t } = useTranslation();
    const { model, work, resolve, askDriver } = useApp();
    const [manual, setManual] = useState(false);
    const { op } = purchase;
    const plate = (id) => model.look.vehicles.get(id)?.plate ?? id;
    const asked = work.driverAsks.includes(op.id);
    if (manual) {
        return (_jsxs(_Fragment, { children: [_jsx(Ask, { purchase: purchase, question: "vehicle" }), _jsx(LinkButton, { className: "justify-self-start", onClick: () => setManual(false), children: t('suggest.back') })] }));
    }
    const why = () => {
        if (s.why === 'gps')
            return t('suggest.gps', { meters: number(s.meters), count: s.minutes, n: number(s.minutes) });
        if (s.why === 'ruled-out') {
            return s.others.map((o) => t(`suggest.not-${o.why}`, { plate: plate(o.vehicleId), driver: o.driverName })).join(' ');
        }
        return [
            t('suggest.history', { count: s.uses, n: number(s.uses), card: op.cardId }),
            s.elsewhere && t('suggest.elsewhere', { driver: s.elsewhere.driverName, card: s.elsewhere.cardId, id: s.elsewhere.purchaseId }),
            t('suggest.notSure'),
        ].filter(Boolean).join(' ');
    };
    return (_jsxs("div", { className: "mt-1 grid gap-3 rounded-lg border border-border-strong p-4", children: [_jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [_jsx("h3", { className: "font-semibold", children: t('suggest.title', { plate: plate(s.vehicleId), driver: s.driverName }) }), _jsx(Badge, { tone: s.level === 'high' ? 'info' : 'warning', icon: Sparkles, children: t(`suggest.${s.level}`) })] }), _jsx("p", { children: why() }), _jsx("p", { className: "text-[13px] text-subtle-foreground", children: t('suggest.inference') }), asked && (_jsxs("div", { role: "status", className: "grid gap-2", children: [_jsxs("p", { className: "flex items-center gap-1 text-[13px] font-semibold text-success", children: [_jsx(Check, { className: "size-4 shrink-0", "aria-hidden": true }), t('suggest.asked', { driver: s.driverName })] }), _jsx(Simulated, { children: t('suggest.simulated') })] })), _jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [_jsx(Button, { onClick: () => resolve(op.id, { question: 'vehicle', vehicleId: s.vehicleId }, { code: 'suggested' }), children: t('suggest.accept') }), !asked && (_jsxs(Button, { variant: "secondary", onClick: () => askDriver(op.id), children: [_jsx(Send, { className: "size-4", strokeWidth: 1.5, "aria-hidden": true }), t('suggest.ask')] }))] }), _jsx(LinkButton, { className: "justify-self-start", onClick: () => setManual(true), children: t('suggest.other') })] }));
}
/** The frame of every question: what is asked, the reason and the button. */
function QuestionForm(props) {
    const { t } = useTranslation();
    return (_jsxs("form", { noValidate: true, onSubmit: props.onSubmit, className: "mt-1 grid gap-3 rounded-lg border border-border-strong p-4", children: [_jsxs("fieldset", { className: "grid gap-2", children: [_jsx("legend", { className: "mb-2 font-semibold", children: props.title }), props.choices, props.error && _jsx("small", { className: "text-[13px] text-destructive", children: props.error })] }), props.children, _jsx(Button, { type: "submit", className: "justify-self-start", children: t('resolve.save') })] }));
}
/** The purchases that show the same invoice, side by side. One answer settles all of them. */
function AskInvoice({ purchase }) {
    const { t } = useTranslation();
    const { model, resolveInvoice } = useApp();
    const [chosen, setChosen] = useState('');
    const [tried, setTried] = useState(false);
    const reason = useReason();
    const group = [purchase.op.id, ...purchase.labels.sharedWith].flatMap((id) => model.byId.get(id) ?? [])
        .sort((a, b) => Date.parse(a.op.at) - Date.parse(b.op.at));
    const invoice = group.find((p) => p.op.invoice)?.op.invoice;
    // If more than one has that amount, the app can't tell them apart.
    const fitting = group.filter((p) => invoiceFits(p, model.byId));
    const suggested = fitting.length === 1 ? fitting[0].op.id : '';
    const submit = (e) => {
        e.preventDefault();
        if (!chosen)
            return setTried(true);
        const why = reason.read();
        if (why)
            resolveInvoice(purchase.op.id, chosen === NONE ? null : chosen, why);
    };
    const pick = (id) => {
        if ((id === NONE) !== (chosen === NONE))
            reason.setCode('');
        setChosen(id);
    };
    return (_jsx(QuestionForm, { title: t('resolve.repeated-invoice.question', { count: group.length, n: number(group.length) }), onSubmit: submit, error: tried && !chosen ? t('resolve.need') : undefined, choices: _jsxs(_Fragment, { children: [_jsx("p", { className: "text-subtle-foreground", children: [invoice && t('resolve.repeated-invoice.amount', { amount: money(invoice.amount) }), t('resolve.repeated-invoice.once')].filter(Boolean).join(' ') }), group.map((p) => (_jsxs(Option, { name: "resolve-invoice", value: p.op.id, checked: chosen === p.op.id, onChange: () => pick(p.op.id), children: [_jsxs("span", { className: "flex flex-wrap items-center justify-between gap-x-3 gap-y-1", children: [_jsxs("b", { className: "font-semibold", children: [p.op.id, p.op.id === purchase.op.id ? _jsxs("span", { className: "font-normal text-subtle-foreground", children: [" \u00B7 ", t('resolve.repeated-invoice.this')] }) : null] }), _jsx("b", { className: "font-semibold tabular-nums", children: money(p.amount) })] }), _jsx("span", { className: "block text-[13px] text-subtle-foreground tabular-nums", children: [model.look.sites.get(p.op.siteId)?.name ?? p.op.siteId, dayHour(p.op.at)].join(' · ') }), p.op.id === suggested && (_jsx("span", { className: "mt-1.5 block", children: _jsx(Badge, { tone: "info", icon: Sparkles, children: t('resolve.repeated-invoice.suggested') }) }))] }, p.op.id))), _jsxs(Option, { name: "resolve-invoice", value: NONE, checked: chosen === NONE, onChange: () => pick(NONE), children: [_jsx("b", { className: "block font-semibold", children: t('resolve.repeated-invoice.none') }), _jsx("span", { className: "block text-[13px] text-subtle-foreground", children: t('resolve.repeated-invoice.noneNote') })] })] }), children: chosen && _jsx(ReasonPicker, { id: "resolve-invoice-why", options: REASONS[`repeated-invoice:${chosen === NONE ? 'other' : 'mine'}`], reason: reason }) }));
}
function useChoices(purchase, question) {
    const { t } = useTranslation();
    const { model } = useApp();
    const { labels, op, settled } = purchase;
    const plate = (id) => model.look.vehicles.get(id)?.plate ?? id;
    const text = (key, values) => t(`resolve.${question}.${key}`, { ...values });
    if (question === 'vehicle') {
        const known = labels.vehicleId;
        const about = known ? [model.look.vehicles.get(known)?.model, plate(known)].filter(Boolean).join(' · ') : '';
        return [
            ...(known
                ? [{ value: known, name: text('this'), note: about }]
                : labels.candidates.map((c) => ({
                    value: c.vehicleId,
                    name: text('suggested', { plate: plate(c.vehicleId) }),
                    note: text('suggestedNote', { driver: c.driverName }),
                }))),
            ...(known && labels.vehicleReasons.includes('retired') ? [{ value: IN_USE, name: text('inUse'), note: text('inUseNote') }] : []),
            { value: OTHER, name: text('other'), note: text('otherNote') },
        ];
    }
    if (question === 'card') {
        const values = { driver: driverName(model.data.assignments, op.request?.driverId ?? ''), card: op.cardId };
        return ['once', 'assign', 'wrong'].map((value) => ({ value, name: text(value), note: text(`${value}Note`, values) }));
    }
    if (question === 'amount') {
        const amount = money(Math.abs(settled.difference));
        return ['claim', 'accept'].map((value) => ({ value, name: text(value), note: text(`${value}Note`, { amount }) }));
    }
    const amount = money(labels.shopAmount);
    return ['company', 'driver'].map((value) => ({ value, name: text(value), note: text(`${value}Note`, { amount }) }));
}
function Ask({ purchase, question }) {
    const { t } = useTranslation();
    const { model, resolve } = useApp();
    const { op, settled, labels } = purchase;
    const choices = useChoices(purchase, question);
    // If the receipt names another vehicle, that's the first one to look at.
    const onReceipt = model.data.vehicles.find((v) => v.plate === op.receipt?.plate && v.id !== labels.vehicleId);
    const [chosen, setChosen] = useState('');
    const [other, setOther] = useState(onReceipt?.id ?? '');
    const [tried, setTried] = useState(false);
    const reason = useReason();
    const id = `resolve-${question}`;
    const reasons = REASONS[`${question}:${chosen}`] ?? REASONS[question] ?? [];
    const pick = (value) => {
        // The offered reasons depend on the answer.
        if (question !== 'vehicle' || (value === IN_USE) !== (chosen === IN_USE))
            reason.setCode('');
        setChosen(value);
    };
    const submit = (e) => {
        e.preventDefault();
        const stillInUse = chosen === IN_USE;
        const vehicleId = chosen === OTHER ? other : stillInUse ? labels.vehicleId : chosen;
        if (!vehicleId)
            return setTried(true);
        const why = reason.read();
        if (!why)
            return;
        const answer = (question === 'vehicle' ? { question, vehicleId, ...(stillInUse && { stillInUse }) } : { question, choice: chosen });
        resolve(op.id, answer, why);
    };
    return (_jsxs(QuestionForm, { title: t(`resolve.${question}.question`, { amount: money(Math.abs(settled.difference)), names: list(labels.card?.owners ?? []) }), onSubmit: submit, error: tried && !chosen ? t('resolve.need') : undefined, choices: choices.map((c) => (_jsxs(Option, { name: id, value: c.value, checked: chosen === c.value, onChange: () => pick(c.value), children: [_jsx("b", { className: "block font-semibold", children: c.name }), c.note && _jsx("span", { className: "block text-[13px] text-subtle-foreground", children: c.note })] }, c.value))), children: [chosen === OTHER && (_jsx(VehicleSearch, { id: `${id}-other`, fleetId: op.fleetId, value: other, except: choices.map((c) => c.value), error: tried && !other ? t('resolve.needVehicle') : undefined, onChange: setOther })), chosen && _jsx(ReasonPicker, { id: `${id}-why`, options: reasons, reason: reason })] }));
}
