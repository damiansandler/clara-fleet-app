import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Ban, Check, Clock } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { rejectDo, rejectWhy } from '@/components/finding-text';
import { ReasonPicker, reasonText, useReason } from '@/components/ReasonPicker';
import { StateBadge } from '@/components/state-badge';
import { StationPicker } from '@/components/StationPicker';
import { TestCases } from '@/components/TestCases';
import { TopBar } from '@/components/TopBar';
import { Alert, Button, Field, linkStyle, Plate, Select, Simulated } from '@/components/ui';
import { cn } from '@/lib/cn';
import { day, hour, list, money, number, parseNumber, requestName } from '@/lib/format';
import { go, href } from '@/lib/router';
import { findDemoCases } from '@/rules/demo-cases';
import { admitsException, canPay, stageOf } from '@/rules/exception';
import { drivers, lastOdometer, stationsFor, usualStation } from '@/rules/new-request';
import { priceOn } from '@/rules/prices';
const PLACE = 'clara-fleet-driver';
/** Where the driver was, to come back to it from Admin. It lasts as long as the tab. */
const place = {
    read: () => {
        try {
            return (sessionStorage.getItem(PLACE) ?? '').split('/').filter(Boolean);
        }
        catch {
            return [];
        }
    },
    save: (parts) => {
        try {
            sessionStorage.setItem(PLACE, parts.join('/'));
        }
        catch {
            // Without storage it goes back to the first case.
        }
    },
};
const casePath = (code) => `caso/${code}`;
/**
 * `parts` is what follows the role in the address: `caso/<case>` or `<driver>`, and the request being looked at, if any.
 * With nothing, it goes back to where the driver was or to the first case.
 */
export function Driver({ parts }) {
    const { t } = useTranslation();
    const { model, original, work, send, sendCase, forgetRequests } = useApp();
    // The examples are looked for with the rules of the files, so they don't vanish when the Admin changes one.
    const cases = useMemo(() => findDemoCases(original), [original]);
    const people = useMemo(() => drivers(model), [model]);
    /** A request being corrected or tried again. The one before stays until the new one is sent. */
    const [fixing, setFixing] = useState(null);
    const exists = ([first, second, third]) => {
        const id = first === 'caso' ? third : second;
        return (first === 'caso' ? cases.some((c) => c.code === second) : people.some((p) => p.id === first)) &&
            (!id || work.requests.some((r) => r.id === id));
    };
    const start = cases.length ? ['caso', cases[0].code] : people.length ? [people[0].id] : [];
    const last = parts.length ? parts : place.read();
    const here = parts.length || exists(last) ? last : start;
    const path = here.join('/');
    useEffect(() => {
        if (parts.length)
            place.save(parts);
    }, [path]);
    const test = here[0] === 'caso' ? cases.find((c) => c.code === here[1]) : undefined;
    const shown = here[0] === 'caso' ? here[2] : here[1];
    const inCase = test && work.requests.find((r) => r.test === test.code && !r.setup);
    const fix = fixing?.where === path ? fixing : null;
    const request = shown ? work.requests.find((r) => r.id === shown) : fix ? undefined : inCase;
    const driver = people.find((d) => d.id === (test ? (shown ? request?.driverId : test.form.driverId) : here[0]));
    const open = (to) => {
        setFixing(null);
        go(`conductor/${to}`);
    };
    const refill = (where, form) => {
        setFixing((f) => ({ where: where.join('/'), form, n: (f?.n ?? 0) + 1 }));
        go(`conductor/${where.map(encodeURIComponent).join('/')}`);
    };
    const retry = (code) => refill(['caso', code], { ...cases.find((c) => c.code === code).form, amount: undefined });
    const again = () => test && !shown ? retry(test.code) : open(test ? casePath(test.code) : driver ? encodeURIComponent(driver.id) : start.join('/'));
    /** The next case nobody tried, after this one and then from the top */
    const at = cases.findIndex((c) => c.code === test?.code);
    const next = [...cases.slice(at + 1), ...cases.slice(0, Math.max(at, 0))].find((c) => !work.requests.some((r) => r.test === c.code && !r.setup));
    const aside = (_jsx(TestCases, { cases: cases, people: people, current: test?.code, retrying: Boolean(fix && inCase), driverId: test ? undefined : here[0], onCase: (code) => open(casePath(code)), onAgain: retry, onDriver: (id) => open(encodeURIComponent(id)), onRestart: () => {
            forgetRequests();
            open(start.join('/'));
        } }));
    if (!driver || (shown && !request)) {
        return (_jsxs(Phone, { name: driver?.name ?? '', aside: aside, children: [_jsx("p", { className: "flex-1 px-4 py-5", children: t('driver.gone') }), _jsx(PhoneFooter, { children: _jsx(Button, { size: "phone", onClick: again, children: t('driver.again') }) })] }));
    }
    const note = test && test.earlier.length > 0 && (_jsx(Simulated, { children: t('driver.setup', {
            count: test.earlier.length,
            n: number(test.earlier.length),
            times: list(test.earlier.map((e) => hour(e.at))),
        }) }));
    return (_jsx(Phone, { name: driver.name, aside: aside, children: request ? (_jsx(Result, { request: request, note: note, again: t(test && !shown ? 'driver.tryAgain' : 'driver.again'), onAgain: again, onNext: test && !shown && next ? () => open(casePath(next.code)) : undefined, onFix: (form) => refill(test ? ['caso', test.code] : [driver.id], form) }, request.id)) : (_jsx(Form, { driver: driver, start: fix?.form ?? (test && { ...test.form, amount: undefined }), note: _jsxs(_Fragment, { children: [fix && inCase && _jsx("p", { className: "text-subtle-foreground", children: t('driver.replaces', { id: requestName(inCase.id) }) }), note] }), onSend: (form) => {
                if (test) {
                    sendCase(test, form);
                    setFixing(null);
                }
                else
                    open(`${encodeURIComponent(driver.id)}/${send(form).id}`);
            } }, `${path}-${fix?.n ?? 0}`)) }));
}
/** On a computer it looks like a phone. On a phone it takes the whole screen, with the cases above. */
const Phone = ({ name, aside, children }) => {
    const { t } = useTranslation();
    return (_jsxs(_Fragment, { children: [_jsx(TopBar, { role: "driver", name: name }), _jsxs("main", { className: "mx-auto grid justify-center pb-12 max-md:grid-cols-[minmax(0,1fr)] md:grid-cols-[390px_minmax(0,380px)] md:gap-12 md:px-6 md:pt-8 md:pb-18", children: [_jsxs("div", { className: "flex min-h-[calc(100dvh-144px)] w-full min-w-0 flex-col overflow-clip border-border-strong bg-card md:min-h-[720px] md:self-start md:rounded-[32px] md:border md:shadow-card", children: [_jsxs("header", { className: "flex items-baseline gap-2 bg-muted px-4 py-2.5 md:grid md:gap-0 md:bg-sidebar md:px-5 md:py-4 md:text-white", children: [_jsx("p", { className: "text-xs text-subtle-foreground md:text-white/75", children: t('entry.driver') }), _jsx("b", { className: "block truncate font-semibold", children: name })] }), children] }), aside] })] }));
};
/** What was typed as a number. If the language changes, it's written again so that it still means the same. */
function useTyped(start, decimals = 0) {
    const { i18n } = useTranslation();
    const [typed, setTyped] = useState({ text: start, language: i18n.language });
    const { text, language } = typed;
    const value = text != null && language !== i18n.language ? parseNumber(text, language) : null;
    const shown = value == null ? text : number(value, 2, decimals);
    return [shown, (next) => setTyped({ text: next, language: i18n.language })];
}
function Form({ driver, start, note, onSend }) {
    const { t } = useTranslation();
    const { model, work } = useApp();
    const today = model.closing.slice(0, 10);
    const startAt = driver.options.findIndex((o) => o.cardId === start?.cardId && o.vehicleId === start?.vehicleId);
    const [chosen, setChosen] = useState(Math.max(startAt, 0));
    const [siteId, setSiteId] = useState(start?.siteId ?? '');
    const [liters, setLiters] = useTyped(start ? number(start.liters) : '');
    // Null while nobody has typed it: the app works it out from the price.
    const [typedAmount, setTypedAmount] = useTyped(start?.amount != null ? number(start.amount, 2, 2) : null, 2);
    const [odometer, setOdometer] = useTyped(start?.odometer != null ? number(start.odometer) : '');
    const [tried, setTried] = useState(false);
    const { cardId, vehicleId } = driver.options[chosen];
    const card = model.look.cards.get(cardId);
    const vehicle = model.look.vehicles.get(vehicleId);
    const limit = work.limits[cardId] ?? card.limit;
    const stations = useMemo(() => stationsFor(model, cardId, vehicle.fuel), [model, cardId, vehicle.fuel]);
    const site = [...stations.near, ...stations.rest].find((s) => s.id === siteId) ?? usualStation(model, cardId, vehicle.fuel);
    const price = site && priceOn(site, vehicle.fuel, today);
    const perLiter = price?.agreed ?? price?.list ?? null;
    const litersValue = parseNumber(liters);
    const worked = litersValue && perLiter ? Math.round(litersValue * perLiter * 100) / 100 : null;
    const amountText = typedAmount ?? (worked == null ? '' : number(worked, 2, 2));
    const amountValue = parseNumber(amountText);
    const odometerValue = parseNumber(odometer);
    const last = lastOdometer(model, vehicleId, work.requests);
    const numberError = (value) => (tried && !value ? t('driver.needNumber') : undefined);
    const submit = (e) => {
        e.preventDefault();
        if (!site || !litersValue || !amountValue || !odometerValue) {
            setTried(true);
            const form = e.currentTarget;
            requestAnimationFrame(() => form.querySelector('[aria-invalid=true]')?.focus());
            return;
        }
        onSend({
            cardId,
            vehicleId,
            driverId: driver.id,
            siteId: site.id,
            liters: litersValue,
            amount: amountValue,
            odometer: odometerValue,
            fuel: vehicle.fuel,
        });
    };
    return (_jsxs("form", { noValidate: true, onSubmit: submit, className: "flex flex-1 flex-col", children: [_jsxs("div", { className: "grid flex-1 content-start gap-5 px-4 py-5", children: [_jsxs("div", { children: [_jsx("h1", { tabIndex: -1, children: t('driver.title') }), _jsx("p", { className: "text-subtle-foreground", children: t('driver.intro') })] }), note, _jsx(MyRequests, { driverId: driver.id }), driver.options.length > 1 && (_jsx(Select, { id: "option", label: t('driver.vehicle'), className: "[&_select]:h-12 [&_select]:text-base", value: chosen, onChange: (e) => {
                            setChosen(Number(e.target.value));
                            setSiteId('');
                            setTypedAmount(null);
                        }, children: driver.options.map((o, i) => (_jsxs("option", { value: i, children: [model.look.vehicles.get(o.vehicleId).plate, " \u00B7 ", t('driver.card', { id: o.cardId })] }, o.cardId + o.vehicleId))) })), _jsxs("div", { className: "grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 rounded-lg bg-muted px-4 py-3.5", children: [_jsx("b", { className: "font-semibold", children: vehicle.model }), _jsx("span", { className: "justify-self-end [&>span]:bg-white", children: _jsx(Plate, { children: vehicle.plate }) }), _jsx("span", { className: "text-subtle-foreground", children: t('driver.card', { id: cardId }) }), _jsx("span", { className: "justify-self-end text-subtle-foreground tabular-nums", children: limit == null ? t('driver.noLimit') : t('driver.upTo', { amount: money(limit) }) })] }), site ? (_jsx(StationPicker, { site: site, stations: stations, cardId: cardId, fuel: vehicle.fuel, onChange: (id) => {
                            setSiteId(id);
                            setTypedAmount(null);
                        } }, cardId + vehicleId)) : (_jsx("p", { children: t('driver.noStations') })), _jsx(Field, { id: "liters", phone: true, inputMode: "decimal", autoComplete: "off", maxLength: 10, label: t('driver.liters'), help: vehicle.tankLiters == null ? undefined : t('driver.tank', { n: number(vehicle.tankLiters) }), error: numberError(litersValue), value: liters, onChange: (e) => {
                            setLiters(e.target.value);
                            setTypedAmount(null);
                        } }), _jsx(Field, { id: "amount", phone: true, inputMode: "decimal", autoComplete: "off", maxLength: 12, label: t('driver.amount'), help: t('driver.amountHint'), error: numberError(amountValue), value: amountText, onChange: (e) => setTypedAmount(e.target.value) }), _jsx(Field, { id: "odometer", phone: true, inputMode: "numeric", autoComplete: "off", maxLength: 11, label: t('driver.odometer'), help: last == null ? undefined : t('driver.last', { n: number(last, 0) }), error: numberError(odometerValue), value: odometer, onChange: (e) => setOdometer(e.target.value) })] }), _jsx(PhoneFooter, { children: _jsxs(Button, { type: "submit", size: "phone", children: [t('driver.send'), amountValue ? ` · ${money(amountValue)}` : ''] }) })] }));
}
const PhoneFooter = ({ children }) => (_jsx("footer", { className: "sticky bottom-0 grid gap-2 border-t bg-card px-4 py-3", children: children }));
const SHOWN = 3;
/** The latest requests, to come back to an answer that was pending. */
function MyRequests({ driverId }) {
    const { t } = useTranslation();
    const { work } = useApp();
    const mine = work.requests.filter((r) => r.driverId === driverId).slice(-SHOWN).reverse();
    if (!mine.length)
        return null;
    return (_jsxs("section", { className: "grid gap-1 rounded-lg border px-4 py-3", children: [_jsx("h2", { className: "text-[13px] font-semibold", children: t('driver.mine') }), _jsx("ul", { children: mine.map((r) => (_jsx("li", { children: _jsxs("a", { href: href(`conductor/${r.test ? casePath(r.test) + (r.setup ? `/${r.id}` : '') : `${encodeURIComponent(driverId)}/${r.id}`}`), className: "flex min-h-11 items-center justify-between gap-3 border-t", children: [_jsx("span", { className: "font-semibold text-link underline underline-offset-3 tabular-nums", children: money(r.amount) }), _jsx(StateBadge, { state: stageOf(r), forDriver: true })] }) }, r.id))) })] }));
}
const HEAD = {
    approved: { icon: Check, tone: 'bg-success-bg text-success' },
    granted: { icon: Check, tone: 'bg-success-bg text-success' },
    asked: { icon: Clock, tone: 'bg-warning-bg text-warning' },
    rejected: { icon: Ban, tone: 'bg-destructive-bg text-destructive' },
    denied: { icon: Ban, tone: 'bg-destructive-bg text-destructive' },
};
function Result({ request, note, again, onNext, onFix, onAgain }) {
    const { t } = useTranslation();
    const { model, ask } = useApp();
    const [asking, setAsking] = useState(false);
    const reason = useReason();
    // The answer takes the place of the form without changing the address, so it brings itself into view.
    useEffect(() => {
        window.scrollTo(0, 0);
        document.querySelector('main h1')?.focus({ preventScroll: true });
    }, []);
    const stage = stageOf(request);
    const reasons = request.decision.findings.filter((f) => f.action === 'reject');
    const advice = [...new Set(reasons.map((f) => rejectDo(t, f)))];
    const site = model.look.sites.get(request.siteId)?.name ?? request.siteId;
    const { cardId, vehicleId, driverId, siteId, liters, amount, odometer, fuel } = request;
    const fix = () => onFix({ cardId, vehicleId, driverId, siteId, liters, amount, odometer, fuel });
    const row = (label, value) => (_jsxs(_Fragment, { children: [_jsx("dt", { className: "text-muted-foreground", children: label }), _jsx("dd", { className: "text-right font-medium", children: value })] }));
    const { icon: Icon, tone } = HEAD[stage];
    const another = onNext && _jsx(Button, { size: "phone", onClick: onNext, children: t('driver.nextCase') });
    const second = onNext ? 'secondary' : 'primary';
    const send = () => {
        const why = reason.read();
        if (why)
            ask(request.id, why);
    };
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "grid flex-1 content-start gap-5 px-4 py-5", children: [_jsxs("div", { className: "grid gap-3", role: "status", children: [_jsx("span", { className: cn('grid size-14 place-items-center rounded-xl', tone), children: _jsx(Icon, { className: "size-7", "aria-hidden": true }) }), _jsx("h1", { tabIndex: -1, className: "text-[28px]/[34px] font-bold", children: t(`driver.${stage}`) }), _jsx("p", { className: "text-base", children: t(request.paid ? 'driver.paidText' : `driver.${stage}Text`, { amount: money(amount), site }) }), stage === 'granted' && !request.paid && _jsx("p", { children: t('driver.grantedOnce', { date: day(request.at) }) })] }), request.answer && (_jsx(Alert, { tone: request.answer.granted ? 'success' : 'info', title: t('driver.managerSaid'), children: _jsx("p", { children: reasonText(t, request.answer.reason) }) })), request.asked && !request.answer && (_jsx(Alert, { tone: "info", title: t('driver.youAsked'), children: _jsx("p", { children: reasonText(t, request.asked.reason) }) })), asking && stage === 'rejected' ? (_jsxs("section", { className: "grid gap-3", children: [_jsx("h2", { children: t('driver.askTitle') }), _jsx(ReasonPicker, { id: "ask-why", phone: true, options: ['longer-trip', 'only-station', 'route'], reason: reason })] })) : (reasons.length > 0 &&
                        stage !== 'granted' && (_jsxs(_Fragment, { children: [_jsx(Alert, { tone: "destructive", title: t('driver.why', { count: reasons.length }), children: reasons.map((f) => (_jsx("p", { children: rejectWhy(t, f) }, f.code))) }), stage !== 'asked' && (_jsx(Alert, { tone: "info", title: t('driver.what'), children: advice.map((a) => (_jsx("p", { children: a }, a))) }))] }))), _jsxs("dl", { className: "grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 tabular-nums", children: [row(t('driver.request'), requestName(request.id)), row(t('driver.station'), site), row(t('driver.liters'), number(liters)), row(t('purchases.amount'), money(amount))] }), _jsx("a", { className: linkStyle, href: href(`admin/cargas/${encodeURIComponent(request.id)}`), children: t('driver.seeAsAdmin') }), note, canPay(request) && _jsx(Simulated, { children: t(request.paid ? 'driver.paidSimulated' : 'driver.simulated') }), stage === 'asked' && _jsx(Simulated, { children: t('driver.askedDemo') })] }), _jsx(PhoneFooter, { children: stage !== 'rejected' ? (_jsxs(_Fragment, { children: [another, _jsx(Button, { size: "phone", variant: second, onClick: onAgain, children: again })] })) : asking ? (_jsxs(_Fragment, { children: [_jsx(Button, { size: "phone", onClick: send, children: t('driver.askSend') }), _jsx(Button, { size: "phone", variant: "secondary", onClick: () => setAsking(false), children: t('app.cancel') })] })) : admitsException(request.decision) ? (_jsxs(_Fragment, { children: [_jsx(Button, { size: "phone", onClick: () => setAsking(true), children: t('driver.ask') }), _jsx(Button, { size: "phone", variant: "secondary", onClick: fix, children: t('driver.fix') })] })) : (_jsxs(_Fragment, { children: [another, _jsx(Button, { size: "phone", variant: second, onClick: fix, children: t('driver.fix') })] })) })] }));
}
