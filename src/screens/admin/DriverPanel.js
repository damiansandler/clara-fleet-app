import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Ban, Check, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { Badge, linkStyle, Plate } from '@/components/ui';
import { cn } from '@/lib/cn';
import { dateRange, list, money, number } from '@/lib/format';
import { href, withReturn } from '@/lib/router';
import { inForceOn } from '@/rules/assignments';
import { isCardBlockedAt } from '@/rules/decide';
import { cardSpending, litersOf } from '@/metrics/cards';
import { Movements } from './Movements';
import { NewRequests } from './NewRequests';
/** One driver, on the right, without leaving the list. */
export function DriverPanel({ id, onClose }) {
    const { t } = useTranslation();
    const { model, work } = useApp();
    const { data, look, closing } = model;
    const today = closing.slice(0, 10);
    const byCard = useMemo(() => cardSpending(model.purchases), [model]);
    const mine = useMemo(() => cardSpending(model.purchases.filter((p) => p.op.request?.driverId === id)), [model, id]);
    const others = (cardId) => [
        ...new Set(data.assignments.filter((a) => a.cardId === cardId && a.driverId !== id && inForceOn(a, today)).map((a) => a.driverName)),
    ];
    const own = data.assignments.filter((a) => a.driverId === id);
    const current = own.filter((a) => inForceOn(a, today));
    const cards = [...new Set((current.length ? current : own).map((a) => a.cardId))];
    const purchases = model.purchases.filter((p) => p.op.request?.driverId === id);
    const fleetId = look.cards.get(cards[0])?.fleetId;
    const h3 = 'text-[15px] font-semibold';
    const box = 'grid gap-0.5 rounded-xl border p-4 tabular-nums';
    const small = 'text-[13px] text-subtle-foreground';
    return (_jsx(Dialog.Root, { open: true, onOpenChange: (open) => !open && onClose(), children: _jsxs(Dialog.Portal, { children: [_jsx(Dialog.Overlay, { className: "fixed inset-0 z-40 bg-sidebar/50" }), _jsxs(Dialog.Content, { "aria-describedby": undefined, className: "fixed inset-y-0 right-0 z-40 grid w-[min(460px,100vw)] content-start gap-6 overflow-y-auto bg-popover p-6 shadow-overlay", children: [_jsxs("div", { className: "pr-10", children: [_jsx(Dialog.Title, { children: own[0]?.driverName ?? id }), _jsx("p", { className: "text-subtle-foreground", children: data.fleets.find((f) => f.id === fleetId)?.name })] }), _jsx(Dialog.Close, { "aria-label": t('app.close'), className: "absolute top-4 right-4 grid size-11 place-items-center rounded-full hover:bg-accent", children: _jsx(X, { className: "size-[18px]", strokeWidth: 1.5, "aria-hidden": true }) }), _jsx(NewRequests, { test: (r) => r.driverId === id }), _jsxs("section", { className: "grid gap-2", children: [_jsxs("h3", { className: h3, children: [t('person.period'), " ", _jsx("span", { className: "font-normal text-subtle-foreground", children: dateRange(model.period.from, model.period.to) })] }), _jsxs("div", { className: "grid grid-cols-2 gap-3", children: [_jsxs("div", { className: box, children: [_jsx("span", { className: small, children: t('nav.purchases') }), _jsx("b", { className: "text-xl font-bold", children: number(purchases.length) })] }), _jsxs("div", { className: box, children: [_jsx("span", { className: small, children: t('fleet.fuel') }), _jsx("b", { className: "text-xl font-bold", children: t('units.liters', { n: number(litersOf(purchases), 0) }) })] })] })] }), _jsxs("section", { className: "grid gap-2", children: [_jsx("h3", { className: h3, children: t('nav.cards') }), cards.map((c) => {
                                    const card = look.cards.get(c);
                                    const limit = work.limits[c] ?? card?.limit;
                                    const uses = (current.length ? current : own).filter((a) => a.cardId === c);
                                    return (_jsxs("div", { className: box, children: [_jsxs("div", { className: "flex items-center justify-between gap-3", children: [_jsxs("b", { className: "font-semibold", children: [_jsx("a", { href: href(withReturn(`admin/tarjetas/${encodeURIComponent(c)}`)), className: cn(linkStyle, 'py-0'), children: c }), card?.form && _jsxs("span", { className: "font-normal text-subtle-foreground", children: [" \u00B7 ", t(`fleet.form.${card.form}`, { defaultValue: card.form })] })] }), card && !isCardBlockedAt(card, closing) ? (_jsx(Badge, { tone: "success", icon: Check, children: t('fleet.cardActive') })) : (_jsx(Badge, { tone: "destructive", icon: Ban, children: t('fleet.cardBlocked') }))] }), _jsxs("span", { children: [t('fleet.limit'), ": ", limit == null ? t('limit.none') : money(limit)] }), _jsxs("span", { children: [t('person.withCard'), ": ", money(mine.get(c) ?? 0)] }), others(c).length > 0 && (_jsx("span", { className: small, children: t('person.shared', { names: list(others(c)), total: money(byCard.get(c) ?? 0) }) })), uses.map((a) => (_jsxs("span", { className: "mt-1 flex flex-wrap items-center gap-2", children: [_jsx("a", { href: href(withReturn(`admin/vehiculos/${encodeURIComponent(a.vehicleId)}`)), className: cn(linkStyle, 'py-0'), children: _jsx(Plate, { children: look.vehicles.get(a.vehicleId)?.plate ?? a.vehicleId }) }), _jsxs("span", { className: small, children: [look.vehicles.get(a.vehicleId)?.model, " \u00B7 ", t('fleet.shift'), ": ", t(`fleet.${a.shift}`, { defaultValue: a.shift }).toLowerCase()] })] }, a.id)))] }, c));
                                })] }), _jsxs("section", { className: "grid gap-1", children: [_jsx("h3", { className: h3, children: t('person.recent') }), _jsx(Movements, { purchases: purchases, from: `desde=conductor&de=${encodeURIComponent(id)}` })] })] })] }) }));
}
