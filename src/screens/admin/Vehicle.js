import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Ban, Check, Minus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { BackLink } from '@/components/BackLink';
import { Badge, Button, Card, linkStyle, Plate } from '@/components/ui';
import { litersOf } from '@/metrics/cards';
import { cn } from '@/lib/cn';
import { capital, dateRange, day, longDate, number, word } from '@/lib/format';
import { go, href, withReturn } from '@/lib/router';
import { yardVehicles } from '@/metrics/spending';
import { inForceOn } from '@/rules/assignments';
import { isCardBlockedAt, isRetiredOn } from '@/rules/decide';
import { ChangedBy, RetireDialog } from './ChangeDialog';
import { Fact, Metric } from './Fact';
import { Layout } from './Layout';
import { listPath } from './list-path';
import { Movements } from './Movements';
import { NewRequests } from './NewRequests';
const TABS = ['general', 'data'];
export function Vehicle({ id, tab }) {
    const { t } = useTranslation();
    const { model, work } = useApp();
    const { data, look, closing } = model;
    const v = look.vehicles.get(id);
    const chosen = tab === 'datos' ? 'data' : 'general';
    const back = _jsx(BackLink, { path: listPath('admin/vehiculos'), name: t('vehicle.back') });
    const [changing, setChanging] = useState(false);
    if (!v)
        return _jsxs(Layout, { section: "vehicles", children: [back, _jsx("p", { children: t('vehicle.missing') })] });
    const today = closing.slice(0, 10);
    const retired = isRetiredOn(v, today);
    const fleet = data.fleets.find((f) => f.id === v.fleetId);
    const range = dateRange(model.period.from, model.period.to);
    const purchases = model.purchases.filter((p) => p.settled.vehicleId === id);
    const assignments = data.assignments.filter((a) => a.vehicleId === id);
    const yard = yardVehicles(data).has(id);
    const change = work.fleet.vehicles[id];
    return (_jsxs(Layout, { section: "vehicles", children: [back, _jsxs("div", { className: "-mt-5 flex flex-wrap items-start justify-between gap-3", children: [_jsxs("div", { children: [_jsx("h1", { tabIndex: -1, children: v.plate }), _jsxs("p", { className: "text-subtle-foreground", children: [v.model, " \u00B7 ", fleet?.name ?? v.fleetId] }), _jsx(ChangedBy, { change: change })] }), _jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [retired ? (_jsx(Badge, { tone: "neutral", icon: Minus, children: v.retiredOn ? t('fleet.retiredSince', { date: day(v.retiredOn) }) : t('fleet.retired') })) : (_jsx(Badge, { tone: "success", icon: Check, children: t('fleet.active') })), _jsx(Button, { variant: "secondary", size: "small", onClick: () => setChanging(true), children: t(retired ? 'change.activate' : 'change.retire') })] })] }), _jsx(RetireDialog, { vehicleId: id, retired: retired, open: changing, onClose: () => setChanging(false) }), _jsx(NewRequests, { test: (r) => r.vehicleId === id }), _jsx("nav", { "aria-label": t('vehicle.tabs'), className: "flex gap-6 border-b", children: TABS.map((x) => (_jsx("a", { href: href(`admin/vehiculos/${encodeURIComponent(id)}${x === 'data' ? '?ver=datos' : ''}`), "aria-current": x === chosen ? 'page' : undefined, className: "-mb-px border-b-2 border-transparent py-2.5 font-medium text-muted-foreground aria-[current]:border-link aria-[current]:font-semibold aria-[current]:text-link", children: t(`vehicle.${x}`) }, x))) }), chosen === 'general' ? (_jsxs(_Fragment, { children: [_jsxs("section", { className: "grid gap-3", children: [_jsxs("h2", { children: [t('vehicle.summary'), " ", _jsx("span", { className: "font-normal text-subtle-foreground", children: range })] }), _jsxs("div", { className: "grid rounded-xl border bg-card max-md:divide-y md:grid-cols-3 md:divide-x md:py-2", children: [_jsx(Metric, { name: t('nav.purchases'), main: number(purchases.length), note: t('vehicle.inPeriod') }), _jsx(Metric, { name: t('fleet.fuel'), main: t('units.liters', { n: number(litersOf(purchases), 0) }), note: capital(word('fuel', v.fuel)) }), _jsx(Metric, { name: t('vehicle.pending'), main: number(purchases.filter((p) => ['review', 'waiting'].includes(p.state)).length), note: t('vehicle.pendingText') })] })] }), _jsxs("div", { className: "grid items-start gap-4 xl:grid-cols-2", children: [_jsxs(Card, { className: "grid gap-3 shadow-card", children: [_jsx("h2", { children: t('nav.purchases') }), _jsx(Movements, { purchases: purchases, from: `desde=vehiculo&de=${encodeURIComponent(id)}` })] }), _jsxs(Card, { className: "grid gap-3 shadow-card", children: [_jsx("h2", { children: t('vehicle.people') }), assignments.length === 0 && _jsx("p", { className: "text-subtle-foreground", children: t(yard ? 'fleet.ownTank' : 'fleet.nobody') }), _jsx("ul", { children: assignments.map((a) => {
                                            const card = look.cards.get(a.cardId);
                                            const blocked = card && isCardBlockedAt(card, closing);
                                            const now = inForceOn(a, today);
                                            return (_jsxs("li", { className: "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 border-t py-2 first:border-t-0", children: [_jsx("a", { href: href(withReturn(`admin/conductores?conductor=${encodeURIComponent(a.driverId)}`)), className: cn(linkStyle, 'justify-self-start py-0'), children: a.driverName }), !now ? (_jsx(Badge, { tone: "neutral", icon: Minus, children: t('vehicle.ended') })) : blocked ? (_jsx(Badge, { tone: "destructive", icon: Ban, children: t('fleet.cardBlocked') })) : (_jsx(Badge, { tone: "success", icon: Check, children: t('fleet.cardActive') })), _jsxs("span", { className: "col-span-2 text-[13px] text-subtle-foreground tabular-nums", children: [_jsx("a", { href: href(withReturn(`admin/tarjetas/${encodeURIComponent(a.cardId)}`)), className: cn(linkStyle, 'py-0'), children: t('driver.card', { id: a.cardId }) }), ' · ', [
                                                                card?.form && t(`fleet.form.${card.form}`, { defaultValue: card.form }).toLowerCase(),
                                                                `${t('fleet.shift')}: ${t(`fleet.${a.shift}`, { defaultValue: a.shift }).toLowerCase()}`,
                                                                a.validFrom && t(a.validTo ? 'vehicle.fromTo' : 'vehicle.from', { from: longDate(a.validFrom), to: a.validTo ? longDate(a.validTo) : '' }),
                                                            ].filter(Boolean).join(' · ')] })] }, a.id));
                                        }) })] })] })] })) : (_jsx(VehicleData, { id: id, retired: retired }))] }));
}
function VehicleData(props) {
    const { t } = useTranslation();
    const { model } = useApp();
    const v = model.look.vehicles.get(props.id);
    const fleet = model.data.fleets.find((f) => f.id === v.fleetId);
    const none = _jsx("span", { className: "font-normal text-subtle-foreground", children: t('fleet.unknown') });
    return (_jsxs("div", { className: "grid items-start gap-4 xl:grid-cols-2", children: [_jsxs(Card, { className: "shadow-card", children: [_jsx("h2", { className: "mb-2", children: t('fleet.fuel') }), _jsxs("dl", { children: [_jsx(Fact, { name: t('vehicle.uses'), children: capital(word('fuel', v.fuel)) }), _jsx(Fact, { name: t('fleet.tank'), children: v.tankLiters == null ? none : t('units.liters', { n: number(v.tankLiters) }) }), _jsx(Fact, { name: t('vehicle.expected'), children: v.expectedKmPerL == null ? none : t('vehicle.kmPerLiter', { n: number(v.expectedKmPerL) }) })] })] }), _jsxs(Card, { className: "shadow-card", children: [_jsx("h2", { className: "mb-2", children: t('vehicle.identity') }), _jsxs("dl", { children: [_jsx(Fact, { name: t('vehicle.plate'), children: _jsx(Plate, { children: v.plate }) }), _jsx(Fact, { name: t('vehicle.model'), children: v.model }), _jsx(Fact, { name: t('period.fleet'), children: fleet?.name ?? v.fleetId }), _jsx(Fact, { name: t('vehicle.company'), children: fleet?.legalEntity || none }), _jsx(Fact, { name: t('vehicle.costCenter'), children: fleet?.costCenter || none }), _jsx(Fact, { name: t('fleet.state'), children: props.retired ? (v.retiredOn ? t('fleet.retiredSince', { date: longDate(v.retiredOn) }) : t('fleet.retired')) : t('fleet.active') })] }), props.retired && _jsx("p", { className: "mt-2 text-[13px] text-subtle-foreground", children: t('vehicle.retiredText') })] })] }));
}
export const openVehicle = (id) => go(`admin/vehiculos/${encodeURIComponent(id)}`);
