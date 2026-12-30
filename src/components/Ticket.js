import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { cn } from '@/lib/cn';
import { NEW } from '@/rules/new-request';
import { hour, longDate, money, number } from '@/lib/format';
/** The receipt, drawn from what was read of it. The files bring no photos, so it says it isn't one. */
export function Ticket({ op, plate }) {
    const { t } = useTranslation();
    const { model } = useApp();
    const { receipt } = op;
    if (!receipt)
        return null;
    const site = model.look.sites.get(op.siteId);
    const other = !!plate && !!receipt.plate && plate.replace(/\W/g, '') !== receipt.plate.replace(/\W/g, '');
    const line = 'my-3 border-t border-dashed border-border-strong';
    const row = 'flex justify-between gap-3';
    return (_jsxs("figure", { className: "mx-auto w-full max-w-[340px]", children: [_jsxs("div", { className: "rounded-t-lg border border-b-2 border-border-strong border-b-input bg-white px-5 py-4 font-mono text-[13px]/5 [border-bottom-style:dashed]", children: [_jsx("p", { className: "text-center font-semibold uppercase", children: site?.name ?? op.siteId }), _jsxs("p", { className: "text-center text-xs text-subtle-foreground", children: [longDate(receipt.at), " \u00B7 ", hour(receipt.at)] }), _jsxs("p", { className: cn('text-center text-xs text-subtle-foreground', other && 'font-semibold text-warning'), children: [receipt.plate ? t('ticket.plate', { plate: receipt.plate }) : t('ticket.noPlate'), other && ` · ${t('ticket.otherPlate')}`] }), _jsx("div", { className: line }), _jsx("ul", { className: "grid gap-2", children: receipt.items.map((i, n) => {
                            const shop = !!i.category && i.category !== 'fuel';
                            return (_jsxs("li", { className: cn(row, shop && '-mx-2 rounded bg-warning-bg px-2 py-1 text-warning'), children: [_jsxs("span", { children: [i.name, _jsx("span", { className: cn('block text-xs', !shop && 'text-subtle-foreground'), children: shop ? t('ticket.notFuel') : i.liters != null && t('units.liters', { n: number(i.liters) }) })] }), _jsx("span", { className: "whitespace-nowrap", children: money(i.amount) })] }, n));
                        }) }), _jsx("div", { className: line }), _jsxs("p", { className: cn(row, 'font-semibold'), children: [_jsx("span", { children: "TOTAL" }), _jsx("span", { children: money(receipt.amount) })] }), receipt.fiscalKey && (_jsx("p", { className: "mt-3 text-[11px]/4 break-all text-subtle-foreground", children: t('ticket.invoice', { key: receipt.fiscalKey }) }))] }), _jsx("figcaption", { className: "mt-2 px-1 text-xs text-subtle-foreground", children: t(op.id.startsWith(NEW) ? 'ticket.noteDemo' : 'ticket.note') })] }));
}
