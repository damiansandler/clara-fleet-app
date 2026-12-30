import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Ban, Check, Clock, Minus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { BackLink } from '@/components/BackLink';
import { Alert, Badge, Button, Card, LinkButton, linkStyle } from '@/components/ui';
import { netCharge, round2 } from '@/data/operations';
import { capital, dateRange, longDate, money, number, word } from '@/lib/format';
import { href } from '@/lib/router';
import { litersOf } from '@/metrics/cards';
import { priceOn } from '@/rules/prices';
import { blockedBy, fuelsOf, overcharged, priceState, upcoming } from '@/rules/stations';
import { Metric } from './Fact';
import { Layout } from './Layout';
import { listPath } from './list-path';
import { Movements } from './Movements';
import { PriceDialog } from './PriceDialog';
const STATE = {
    agreed: { tone: 'success', icon: Check },
    expired: { tone: 'warning', icon: Clock },
    none: { tone: 'neutral', icon: Minus },
};
/** One station: what was bought there, what it charges and who can't use it. */
export function Station({ id }) {
    const { t } = useTranslation();
    const { model, work, setPrice, resetPrices } = useApp();
    // Null: closed. Empty: adding a fuel.
    const [editing, setEditing] = useState(null);
    const site = model.look.sites.get(id);
    const purchases = useMemo(() => model.purchases.filter((p) => p.op.siteId === id), [model, id]);
    const back = _jsx(BackLink, { path: listPath('admin/estaciones'), name: t('station.back') });
    if (!site)
        return _jsxs(Layout, { section: "stations", children: [back, _jsx("p", { children: t('station.missing') })] });
    const today = model.closing.slice(0, 10);
    const blocked = blockedBy(model, id, today);
    const over = overcharged(purchases);
    const spent = round2(purchases.reduce((s, p) => s + (netCharge(p.op) ?? 0), 0));
    const fuels = fuelsOf(site);
    return (_jsxs(Layout, { section: "stations", children: [back, _jsxs("div", { className: "-mt-5 flex flex-wrap items-start justify-between gap-3", children: [_jsxs("div", { children: [_jsx("h1", { tabIndex: -1, children: site.name }), _jsx("p", { className: "text-subtle-foreground", children: site.city })] }), blocked.length ? (_jsx(Badge, { tone: "destructive", icon: Ban, children: t('station.blockedIn', { count: blocked.length, n: number(blocked.length) }) })) : (_jsx(Badge, { tone: "success", icon: Check, children: t('fleet.allowed') }))] }), _jsxs("section", { className: "grid gap-3", children: [_jsxs("h2", { children: [t('vehicle.summary'), " ", _jsx("span", { className: "font-normal text-subtle-foreground", children: dateRange(model.period.from, model.period.to) })] }), _jsxs("div", { className: "grid rounded-xl border bg-card max-md:divide-y md:grid-cols-3 md:divide-x md:py-2", children: [_jsx(Metric, { name: t('nav.purchases'), main: number(purchases.length), note: t('vehicle.inPeriod') }), _jsx(Metric, { name: t('driver.liters'), main: number(litersOf(purchases), 0), note: t('station.litersNote') }), _jsx(Metric, { name: t('dashboard.spend'), main: money(spent), note: t('station.spentNote') })] }), over.count > 0 ? (_jsx(Alert, { tone: "warning", title: t('station.over', { count: over.count, n: number(over.count), amount: money(over.amount) }), children: _jsx("p", { children: t('station.overText') }) })) : (purchases.length > 0 && _jsx("p", { className: "text-subtle-foreground", children: t('station.overNone') }))] }), _jsxs(Card, { className: "grid gap-3 shadow-card", children: [_jsxs("div", { className: "flex flex-wrap items-start justify-between gap-3", children: [_jsxs("div", { className: "flex-[1_1_280px]", children: [_jsx("h2", { children: t('station.prices') }), _jsx("p", { className: "text-subtle-foreground", children: t('station.pricesText') })] }), _jsx(Button, { variant: "secondary", size: "small", onClick: () => setEditing(''), children: t('station.addFuel') })] }), fuels.length === 0 && _jsx("p", { children: t('station.noFuels') }), _jsx("ul", { children: fuels.map((fuel) => {
                            const p = priceOn(site, fuel, today);
                            const state = priceState(p);
                            const next = upcoming(site, fuel, today);
                            const name = word('fuel', fuel);
                            return (_jsxs("li", { className: "flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t py-3 first:border-t-0", children: [_jsxs("div", { className: "grid flex-[1_1_260px] gap-0.5 tabular-nums", children: [_jsxs("span", { className: "flex flex-wrap items-center gap-2", children: [_jsx("b", { className: "font-semibold", children: capital(name) }), _jsx(Badge, { ...STATE[state], children: t(`station.${state}`) })] }), p?.agreed != null && (_jsxs("span", { children: [t('fleet.agreed', { price: money(p.agreed) }), p.agreedUntil && ` ${t('fleet.until', { date: longDate(p.agreedUntil) })}`] })), state === 'expired' && _jsx("span", { children: t('fleet.expired', { date: longDate(p.expiredOn) }) }), next && _jsx("span", { className: "font-medium text-info", children: t('station.next', { date: longDate(next.agreedFrom), price: money(next.agreed) }) }), _jsx("span", { className: "text-[13px] text-subtle-foreground", children: p?.list != null ? t('fleet.listPrice', { price: money(p.list) }) : t('station.noList') })] }), _jsxs("div", { className: "flex flex-wrap items-center gap-x-4 gap-y-2", children: [_jsx(Button, { variant: "secondary", size: "small", "aria-label": `${t(state === 'expired' ? 'station.renew' : state === 'agreed' ? 'station.edit' : 'station.add')}: ${name}`, onClick: () => setEditing(fuel), children: t(state === 'expired' ? 'station.renew' : state === 'agreed' ? 'station.edit' : 'station.add') }), _jsx(LinkButton, { "aria-label": `${t('station.remove')}: ${name}`, onClick: () => setPrice(id, { fuel, removed: true }), children: t('station.remove') })] })] }, fuel));
                        }) }), id in work.fleet.stations && (_jsx(Alert, { tone: "info", title: t('station.changed'), children: _jsx(LinkButton, { className: "justify-self-start", onClick: () => resetPrices(id), children: t('station.reset') }) }))] }), _jsxs("div", { className: "grid items-start gap-4 xl:grid-cols-2", children: [_jsxs(Card, { className: "grid gap-3 shadow-card", children: [_jsx("h2", { children: t('nav.purchases') }), _jsx(Movements, { purchases: purchases, from: `desde=estacion&de=${encodeURIComponent(id)}` })] }), _jsxs(Card, { className: "grid gap-3 shadow-card", children: [_jsx("h2", { children: t('station.blockedTitle') }), blocked.length === 0 ? (_jsx("p", { className: "text-subtle-foreground", children: t('station.blockedNone') })) : (_jsx("ul", { children: blocked.map((f) => (_jsxs("li", { className: "flex flex-wrap items-center justify-between gap-x-4 border-t py-2 first:border-t-0", children: [_jsx("span", { children: f.name }), _jsx("a", { href: href(`admin/reglas?${new URLSearchParams({ flota: f.id, regla: 'blocked-site' })}`), className: linkStyle, children: t('detail.seeRule') })] }, f.id))) }))] })] }), _jsx(PriceDialog, { site: site, fuel: editing ?? '', open: editing != null, onClose: () => setEditing(null) })] }));
}
