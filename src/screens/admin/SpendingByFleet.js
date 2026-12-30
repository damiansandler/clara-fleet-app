import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { Card, LinkButton } from '@/components/ui';
import { vehiclesOf } from '@/data/model';
import { cn } from '@/lib/cn';
import { money, number, percent } from '@/lib/format';
import { spending } from '@/metrics/spending';
const TOP = 5;
/** Fleets from highest to lowest. Opening one, or choosing it in the filter, shows its vehicles. */
export function SpendingByFleet({ all }) {
    const { t } = useTranslation();
    const { model, view } = useApp();
    const [opened, setOpened] = useState('');
    const fleetId = view.summaryFleet || (all.byFleet.some((f) => f.id === opened) ? opened : '');
    const data = useMemo(() => {
        if (!fleetId || view.summaryFleet)
            return all;
        return spending(model.data, model.purchases.map((p) => p.op), vehiclesOf(model.purchases), view.period, fleetId);
    }, [all, fleetId, model, view]);
    const fleetName = (id) => model.data.fleets.find((f) => f.id === id)?.name ?? id;
    const rows = fleetId
        ? data.byVehicle.map((v) => {
            const vehicle = model.look.vehicles.get(v.id);
            return { ...v, name: vehicle?.plate ?? v.id, note: vehicle?.model ?? '' };
        })
        : data.byFleet.map((f) => ({
            ...f,
            name: fleetName(f.id),
            note: t('dashboard.charged', { count: f.purchases, n: number(f.purchases) }),
        }));
    const shown = rows.slice(0, TOP);
    const others = rows.length - shown.length;
    const max = Math.max(shown[0]?.amount ?? 0, fleetId ? data.noVehicle : 0) || 1;
    const row = (r, i) => {
        const body = (_jsxs(_Fragment, { children: [_jsx("span", { className: "font-medium text-muted-foreground", children: i + 1 }), _jsxs("span", { className: "grid min-w-0", children: [_jsx("b", { className: cn('font-semibold', !fleetId && 'text-link underline underline-offset-3'), children: r.name }), _jsx("small", { className: "text-xs text-muted-foreground", children: r.note })] }), _jsxs("span", { className: "grid text-right", children: [_jsx("b", { className: "font-semibold", children: money(r.amount) }), _jsx("small", { className: "text-xs text-muted-foreground", children: t('dashboard.ofTotal', { pct: percent(r.share) }) })] }), _jsx(Meter, { share: r.amount / max })] }));
        const grid = 'grid w-full grid-cols-[20px_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 rounded-md px-2 py-1.5 text-left';
        return (_jsx("li", { children: fleetId ? (_jsx("div", { className: grid, children: body })) : (_jsx("button", { type: "button", className: cn(grid, 'hover:bg-accent'), onClick: () => setOpened(r.id), children: body })) }, r.id));
    };
    return (_jsxs(Card, { className: "grid content-start gap-3", children: [_jsxs("div", { className: "flex min-h-9 flex-wrap items-center justify-between gap-x-4", children: [_jsx("h3", { className: "text-base font-semibold", children: fleetId ? t('dashboard.byVehicle', { fleet: fleetName(fleetId) }) : t('dashboard.byFleet') }), fleetId && !view.summaryFleet && (_jsx(LinkButton, { onClick: () => setOpened(''), children: t('dashboard.backFleets') }))] }), _jsx("p", { className: "text-subtle-foreground", children: t(fleetId ? 'dashboard.byVehicleText' : 'dashboard.byFleetText') }), _jsx("ol", { className: "-mx-2 grid gap-1 tabular-nums", children: shown.map(row) }), fleetId && data.noVehicle > 0 && (_jsxs("div", { className: "grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-1 border-t pt-3 tabular-nums", children: [_jsxs("span", { className: "grid", children: [_jsx("b", { className: "font-semibold", children: t('dashboard.noVehicle') }), _jsx("small", { className: "text-xs text-muted-foreground", children: t('dashboard.noVehicleText') })] }), _jsxs("span", { className: "grid text-right", children: [_jsx("b", { className: "font-semibold", children: money(data.noVehicle) }), _jsx("small", { className: "text-xs text-muted-foreground", children: t('dashboard.ofTotal', { pct: percent(data.noVehicle / data.total) }) })] })] })), others > 0 && (_jsx("p", { className: "text-[13px] text-subtle-foreground", children: t(fleetId ? 'dashboard.others' : 'dashboard.otherFleets', { count: others, n: number(others) }) }))] }));
}
const Meter = ({ share }) => (_jsx("span", { className: "col-span-2 col-start-2 h-2 overflow-hidden rounded bg-muted", children: _jsx("span", { className: "block h-full rounded-r bg-chart-1", style: { width: `${share * 100}%` } }) }));
