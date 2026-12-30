import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Ban, Check } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { BackLink } from '@/components/BackLink';
import { Badge, Button, Card, linkStyle, Plate } from '@/components/ui';
import { vehiclesOf } from '@/data/model';
import { cn } from '@/lib/cn';
import { capital, dateRange, dayHour, money, number } from '@/lib/format';
import { href, withReturn } from '@/lib/router';
import { litersOf } from '@/metrics/cards';
import { spending } from '@/metrics/spending';
import { inForceOn } from '@/rules/assignments';
import { isCardBlockedAt } from '@/rules/decide';
import { BlockDialog, ChangedBy } from './ChangeDialog';
import { Fact, Metric } from './Fact';
import { Layout } from './Layout';
import { LimitDialog } from './LimitDialog';
import { listPath } from './list-path';
import { Movements } from './Movements';
import { NewRequests } from './NewRequests';
import { SpendingOverTime } from './SpendingOverTime';
/** One card: who uses it, how much it allows and what was spent with it. It's changed here, not in the list. */
export function CardPage({ id }) {
    const { t } = useTranslation();
    const { model, work } = useApp();
    const [dialog, setDialog] = useState(null);
    const { data, look, closing, period } = model;
    const card = look.cards.get(id);
    const purchases = useMemo(() => model.purchases.filter((p) => p.op.cardId === id), [model, id]);
    const spent = useMemo(() => spending(data, purchases.map((p) => p.op), vehiclesOf(purchases), period), [data, purchases, period]);
    const back = _jsx(BackLink, { path: listPath('admin/tarjetas'), name: t('card.back') });
    if (!card)
        return _jsxs(Layout, { section: "cards", children: [back, _jsx("p", { children: t('card.missing') })] });
    const today = closing.slice(0, 10);
    const blocked = isCardBlockedAt(card, closing);
    const limit = work.limits[id] ?? card.limit;
    const asLimit = (n) => (n == null ? capital(t('limit.none')) : money(n));
    const people = data.assignments.filter((a) => a.cardId === id && inForceOn(a, today));
    const fleet = data.fleets.find((f) => f.id === card.fleetId);
    const none = _jsx("span", { className: "font-normal text-subtle-foreground", children: t('fleet.unknown') });
    return (_jsxs(Layout, { section: "cards", children: [back, _jsxs("div", { className: "-mt-5 flex flex-wrap items-start justify-between gap-3", children: [_jsxs("div", { children: [_jsxs("h1", { tabIndex: -1, children: [t('driver.card', { id }), card.last4 && _jsxs("span", { className: "font-normal", children: [" \u2022\u2022\u2022\u2022 ", card.last4] })] }), _jsx("p", { className: "text-subtle-foreground", children: fleet?.name ?? card.fleetId }), _jsx(ChangedBy, { change: work.fleet.cards[id] })] }), _jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [blocked ? (_jsx(Badge, { tone: "destructive", icon: Ban, children: card.blockedAt ? t('fleet.cardBlockedSince', { date: dayHour(card.blockedAt) }) : t('fleet.cardBlocked') })) : (_jsx(Badge, { tone: "success", icon: Check, children: t('fleet.cardActive') })), _jsx(Button, { variant: "secondary", size: "small", onClick: () => setDialog('limit'), children: t('detail.changeLimit') }), _jsx(Button, { variant: "secondary", size: "small", onClick: () => setDialog('block'), children: t(blocked ? 'change.unblock' : 'change.block') })] })] }), _jsx(NewRequests, { test: (r) => r.cardId === id }), _jsxs("section", { className: "grid gap-3", children: [_jsxs("h2", { children: [t('vehicle.summary'), " ", _jsx("span", { className: "font-normal text-subtle-foreground", children: dateRange(period.from, period.to) })] }), _jsxs("div", { className: "grid rounded-xl border bg-card max-md:divide-y md:grid-cols-3 md:divide-x md:py-2", children: [_jsx(Metric, { name: t('dashboard.spend'), main: money(spent.total), note: t('dashboard.charged', { count: spent.charged, n: number(spent.charged) }) }), _jsx(Metric, { name: t('nav.purchases'), main: number(purchases.length), note: t('units.liters', { n: number(litersOf(purchases), 0) }) }), _jsx(Metric, { name: t('fleet.limit'), main: asLimit(limit), note: id in work.limits ? t('fleet.limitBefore', { amount: asLimit(card.limit) }) : t('card.perPurchase') })] })] }), _jsxs("div", { className: "grid items-start gap-4 xl:grid-cols-2", children: [spent.charged > 0 && _jsx(SpendingOverTime, { data: spent, period: period }), _jsxs(Card, { className: "shadow-card", children: [_jsx("h2", { className: "mb-2", children: t('card.data') }), _jsxs("dl", { children: [_jsx(Fact, { name: t('fleet.type'), children: card.form ? t(`fleet.form.${card.form}`, { defaultValue: card.form }) : none }), _jsx(Fact, { name: t('fleet.driver'), children: people.length === 0 ? (_jsx("span", { className: "font-normal text-subtle-foreground", children: t('fleet.nobody') })) : (people.map((a) => (_jsxs("div", { children: [_jsx("a", { href: href(withReturn(`admin/conductores?conductor=${encodeURIComponent(a.driverId)}`)), className: cn(linkStyle, 'py-0'), children: a.driverName }), _jsxs("span", { className: "font-normal text-subtle-foreground", children: [' ', "\u00B7 ", t('fleet.shift'), ": ", t(`fleet.${a.shift}`, { defaultValue: a.shift }).toLowerCase()] })] }, a.id)))) }), _jsx(Fact, { name: t('fleet.vehicle'), children: people.length === 0 ? (_jsx("span", { className: "font-normal text-subtle-foreground", children: t('fleet.noVehicle') })) : ([...new Set(people.map((a) => a.vehicleId))].map((v) => (_jsxs("div", { children: [_jsx("a", { href: href(withReturn(`admin/vehiculos/${encodeURIComponent(v)}`)), className: cn(linkStyle, 'py-0'), children: _jsx(Plate, { children: look.vehicles.get(v)?.plate ?? v }) }), ' ', _jsx("span", { className: "font-normal text-subtle-foreground", children: look.vehicles.get(v)?.model })] }, v)))) }), _jsx(Fact, { name: t('period.fleet'), children: fleet?.name ?? card.fleetId })] })] }), _jsxs(Card, { className: "grid gap-3 shadow-card", children: [_jsx("h2", { children: t('nav.purchases') }), _jsx(Movements, { purchases: purchases, from: `desde=tarjeta&de=${encodeURIComponent(id)}` })] })] }), _jsx(LimitDialog, { fleetId: card.fleetId, cardId: id, open: dialog === 'limit', onClose: () => setDialog(null) }), _jsx(BlockDialog, { cardId: id, blocked: blocked, open: dialog === 'block', onClose: () => setDialog(null) })] }));
}
