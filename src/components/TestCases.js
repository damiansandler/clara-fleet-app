import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { cn } from '@/lib/cn';
import { hour, longDate, number } from '@/lib/format';
import { matches } from '@/lib/search';
import { groupOf, runCase } from '@/rules/demo-cases';
import { stageOf } from '@/rules/exception';
import { StateBadge } from './state-badge';
import { Actions, Button, Dialog, Field, LinkButton, Plate } from './ui';
const GROUPS = ['approved', 'exception', 'never'];
/** Approved, but with something worth saying beforehand */
const DETAIL = ['odometer', 'expired-price'];
const SHOWN = 6;
/** What to try, beside the phone. On a small screen it goes above it, closed. */
export function TestCases(props) {
    const { t } = useTranslation();
    const { model, work } = useApp();
    const [open, setOpen] = useState(false);
    const [searching, setSearching] = useState(!props.cases.length);
    const [asking, setAsking] = useState(false);
    const { cases, current } = props;
    const requestOf = (code) => work.requests.find((r) => r.test === code && !r.setup);
    const state = (r) => r ? _jsx(StateBadge, { state: stageOf(r), forDriver: true }) : _jsx("span", { className: "text-[13px] whitespace-nowrap text-subtle-foreground", children: t('driver.untried') });
    /** With the rules as they are now the answer may be another one. Unless the request is no longer the one of the case. */
    const changed = (c, r) => {
        const same = !r || ['siteId', 'liters', 'odometer', 'cardId', 'vehicleId'].every((k) => r[k] === c.form[k]);
        if (!same)
            return t('driver.edited');
        const others = work.requests.filter((other) => other.test !== c.code);
        const now = (r ?? runCase(model, c, others, work.limits).request).decision.outcome === 'rejected';
        const original = groupOf(c.code) !== 'approved';
        return now === original ? null : t(original ? 'driver.wasRejected' : 'driver.wasApproved');
    };
    const name = (c) => t(c.earlier.length === 2 ? 'driver.thirdFillup' : `driver.case.${c.code}`);
    const close = (then) => {
        setOpen(false);
        then();
    };
    const chosen = cases.find((c) => c.code === current);
    return (_jsxs("aside", { className: "min-w-0 max-md:order-first max-md:border-b", "aria-label": t('driver.casesTitle'), children: [_jsxs("button", { type: "button", "aria-expanded": open, className: "flex min-h-13 w-full items-center gap-3 px-4 py-2 text-left md:hidden", onClick: () => setOpen(!open), children: [_jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block text-xs text-subtle-foreground", children: t('driver.casesTitle') }), _jsx("b", { className: "block font-semibold", children: chosen ? name(chosen) : t('driver.free') })] }), chosen && state(requestOf(chosen.code)), _jsx(ChevronDown, { className: cn('size-5 shrink-0', open && 'rotate-180'), strokeWidth: 1.5, "aria-hidden": true })] }), _jsxs("div", { className: cn('grid gap-5 max-md:px-4 max-md:pt-2 max-md:pb-5', !open && 'max-md:hidden'), children: [_jsxs("div", { children: [_jsx("h2", { className: "max-md:hidden", children: t('driver.casesTitle') }), _jsx("p", { className: "text-subtle-foreground", children: t(cases.length ? 'driver.casesText' : 'driver.noCases') })] }), GROUPS.map((group) => {
                        const some = cases.filter((c) => groupOf(c.code) === group);
                        if (!some.length)
                            return null;
                        return (_jsxs("section", { className: "grid gap-1.5", children: [_jsx("h3", { className: "text-[13px] font-semibold text-muted-foreground", children: t(`driver.group.${group}`) }), _jsx("ul", { className: "overflow-clip rounded-xl border bg-card", children: some.map((c) => {
                                        const request = requestOf(c.code);
                                        const note = changed(c, props.retrying && c.code === current ? undefined : request);
                                        const on = c.code === current;
                                        return (_jsxs("li", { className: cn('border-t border-l-3 border-l-transparent first:border-t-0', on && 'border-l-primary bg-accent'), children: [_jsxs("button", { type: "button", "aria-current": on || undefined, className: "flex min-h-12 w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-accent", onClick: () => close(() => props.onCase(c.code)), children: [_jsxs("span", { className: "min-w-0", children: [_jsx("span", { className: cn('block', on && 'font-semibold'), children: name(c) }), DETAIL.includes(c.code) && (_jsx("span", { className: "block text-[13px] text-subtle-foreground", children: t(`driver.caseDetail.${c.code}`) })), note && _jsx("span", { className: "block text-[13px] text-subtle-foreground", children: note })] }), state(request)] }), request && (_jsx(LinkButton, { className: "mx-4 -mt-2 mb-1.5 text-[13px] max-md:min-h-11", "aria-label": `${t('driver.tryAgain')}: ${name(c)}`, onClick: () => close(() => props.onAgain(c.code)), children: t('driver.tryAgain') }))] }, c.code));
                                    }) })] }, group));
                    }), _jsxs("div", { className: "flex flex-wrap gap-x-6", children: [_jsx(LinkButton, { className: "min-h-11", "aria-expanded": searching, onClick: () => setSearching(!searching), children: t('driver.otherDriver') }), work.requests.length > 0 && (_jsx(LinkButton, { className: "min-h-11", onClick: () => setAsking(true), children: t('driver.restart') }))] }), searching && _jsx(DriverSearch, { people: props.people, current: props.driverId, onPick: (id) => close(() => props.onDriver(id)) }), _jsx("p", { className: "text-[13px] text-subtle-foreground", children: t('driver.guideDate', { date: longDate(model.closing), time: hour(model.closing) }) })] }), _jsxs(Dialog, { open: asking, onClose: () => setAsking(false), title: t('driver.restartTitle'), children: [_jsx("p", { children: t('driver.restartText') }), _jsxs(Actions, { children: [_jsx(Button, { variant: "secondary", onClick: () => setAsking(false), children: t('app.cancel') }), _jsx(Button, { onClick: () => {
                                    setAsking(false);
                                    close(props.onRestart);
                                }, children: t('driver.restart') })] })] })] }));
}
/** Any driver of the data, to make a request from scratch. */
function DriverSearch({ people, current, onPick }) {
    const { t } = useTranslation();
    const { model } = useApp();
    const [text, setText] = useState('');
    const found = people
        .map((p) => ({ ...p, vehicles: [...new Set(p.options.map((o) => o.vehicleId))].map((id) => model.look.vehicles.get(id)) }))
        .filter((p) => matches(text, p.name, ...p.options.map((o) => o.cardId), ...p.vehicles.map((v) => v.plate)));
    return (_jsxs("div", { className: "grid gap-2", children: [_jsx(Field, { id: "driver-search", type: "search", autoComplete: "off", label: t('driver.searchDriver'), help: t('driver.searchDriverHelp'), value: text, onChange: (e) => setText(e.target.value) }), _jsx("ul", { className: "overflow-clip rounded-xl border bg-card empty:hidden", children: found.slice(0, SHOWN).map((p) => (_jsx("li", { className: "border-t first:border-t-0", children: _jsxs("button", { type: "button", "aria-current": p.id === current || undefined, className: cn('flex min-h-11 w-full items-center justify-between gap-3 px-4 py-2 text-left hover:bg-accent', p.id === current && 'bg-accent font-semibold'), onClick: () => onPick(p.id), children: [_jsx("span", { className: "min-w-0", children: p.name }), _jsx("span", { className: "flex flex-wrap justify-end gap-1", children: p.vehicles.map((v) => (_jsx(Plate, { children: v.plate }, v.id))) })] }) }, p.id))) }), _jsx("p", { role: "status", className: "text-[13px] text-subtle-foreground empty:hidden", children: found.length === 0
                    ? t('driver.driverNotFound')
                    : found.length > SHOWN
                        ? t('resolve.vehicle.more', { count: found.length - SHOWN, n: number(found.length - SHOWN) })
                        : '' })] }));
}
