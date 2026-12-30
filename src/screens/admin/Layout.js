import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ArrowLeftToLine, ArrowRightToLine, FileSpreadsheet, CreditCard, IdCard, LayoutGrid, List, MapPin, Menu, ReceiptText, SlidersHorizontal, Truck, } from 'lucide-react';
import { Tooltip } from 'radix-ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { Logo, TopBar } from '@/components/TopBar';
import { cn } from '@/lib/cn';
import { number } from '@/lib/format';
import { href } from '@/lib/router';
import { stageOf } from '@/rules/exception';
import { menuFolded, rememberMenu } from './menu-state';
const GROUPS = [
    // What is used every day goes first. What Finance uses to close the month, and what is set up once, go last.
    {
        items: [
            { id: 'dashboard', path: 'admin', icon: LayoutGrid },
            { id: 'purchases', path: 'admin/cargas', icon: List },
        ],
    },
    {
        title: 'nav.groupFleet',
        items: [
            { id: 'vehicles', path: 'admin/vehiculos', icon: Truck },
            { id: 'drivers', path: 'admin/conductores', icon: IdCard },
            { id: 'cards', path: 'admin/tarjetas', icon: CreditCard },
        ],
    },
    {
        title: 'nav.groupFuel',
        items: [
            { id: 'stations', path: 'admin/estaciones', icon: MapPin },
        ],
    },
    {
        title: 'nav.groupFinance',
        items: [
            { id: 'closing', path: 'admin/contabilidad', icon: ReceiptText },
            { id: 'reports', path: 'admin/reportes', icon: FileSpreadsheet },
        ],
    },
    { title: 'nav.groupSetup', items: [{ id: 'rules', path: 'admin/reglas', icon: SlidersHorizontal }] },
];
const item = 'flex min-h-8.5 items-center gap-3 rounded-md px-3 font-medium hover:bg-white/7 max-lg:min-h-11';
/** On a computer the menu can be folded down to its icons. On a phone it opens with a button. */
export function Layout({ section, children }) {
    const { t } = useTranslation();
    const { model, work } = useApp();
    const [folded, setFolded] = useState(menuFolded);
    const [open, setOpen] = useState(false);
    const fold = t(folded ? 'nav.unfold' : 'nav.fold');
    const FoldIcon = folded ? ArrowRightToLine : ArrowLeftToLine;
    const pending = model.purchases.filter((p) => p.state === 'review').length + work.requests.filter((r) => stageOf(r) === 'asked').length;
    return (_jsxs("div", { className: cn('grid min-h-[calc(100dvh-40px)] grid-cols-[minmax(0,1fr)] grid-rows-[auto_auto_1fr] lg:grid-rows-[auto_1fr]', folded ? 'lg:grid-cols-[64px_minmax(0,1fr)]' : 'lg:grid-cols-[240px_minmax(0,1fr)]'), children: [_jsx(TopBar, { role: "admin", beside: true }), _jsxs("nav", { "aria-label": t('app.sections'), className: "on-dark bg-sidebar p-2 text-white lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:px-3 lg:pt-0 lg:pb-5", children: [_jsxs("button", { type: "button", "aria-expanded": open, onClick: () => setOpen(!open), className: cn(item, 'w-full lg:hidden'), children: [_jsx(Menu, { className: "size-5", strokeWidth: 1.5, "aria-hidden": true }), _jsxs("span", { className: "sr-only", children: [t('nav.open'), ": "] }), t(`nav.${section}`)] }), _jsxs(Tooltip.Provider, { delayDuration: 200, children: [_jsxs("div", { className: cn('mb-1 flex shrink-0 items-center max-lg:hidden', folded ? 'flex-col' : 'justify-between pl-3'), children: [_jsx("div", { className: "flex h-13 items-center", children: _jsx(Logo, {}) }), _jsx(Name, { show: folded, name: fold, children: _jsx("button", { type: "button", "aria-label": fold, "aria-expanded": !folded, onClick: () => {
                                                rememberMenu(!folded);
                                                setFolded(!folded);
                                            }, className: "grid size-10 place-items-center rounded-md text-white/75 hover:bg-white/7 hover:text-white", children: _jsx(FoldIcon, { className: "size-[18px]", strokeWidth: 1.5, "aria-hidden": true }) }) })] }), _jsx("div", { className: cn('gap-0.5 lg:grid', open ? 'grid' : 'hidden'), children: GROUPS.map((g) => (_jsxs("div", { className: cn('grid gap-0.5', g.title && 'mt-2.5'), children: [g.title && (_jsx("h2", { className: cn('px-3 pb-1 text-xs font-semibold text-white/65', folded && 'lg:sr-only'), children: t(g.title) })), g.items.map(({ id, path, icon: Icon }) => (_jsx(Name, { show: folded, name: t(`nav.${id}`), children: _jsxs("a", { href: href(path), "aria-current": id === section ? 'page' : undefined, onClick: () => setOpen(false), className: cn(item, folded && 'lg:justify-center lg:px-0', id === section && 'bg-white/12 shadow-[inset_3px_0_#a4eb71]'), children: [_jsx(Icon, { className: "size-[18px] shrink-0", strokeWidth: 1.5, "aria-hidden": true }), _jsx("span", { className: cn('min-w-0 flex-1', folded && 'lg:sr-only'), children: t(`nav.${id}`) }), id === 'purchases' && pending > 0 && (_jsxs("span", { className: cn('rounded-full bg-[#a4eb71] px-2 text-xs/5 font-bold text-[#00081c] tabular-nums', folded && 'lg:hidden'), children: [_jsx("span", { "aria-hidden": true, children: number(pending) }), _jsx("span", { className: "sr-only", children: t('nav.pending', { n: number(pending) }) })] }))] }) }, id)))] }, g.title ?? 'top'))) })] })] }), _jsx("main", { className: "min-w-0 px-4 pt-5 pb-12 md:px-6 md:pt-7 md:pb-18", children: _jsx("div", { className: "mx-auto grid max-w-[1120px] gap-6", children: children }) })] }));
}
/** The name of an icon, with the mouse or the keyboard, while the menu is folded. */
const Name = ({ show, name, children }) => {
    const [open, setOpen] = useState(false);
    return (_jsxs(Tooltip.Root, { open: show && open, onOpenChange: setOpen, children: [_jsx(Tooltip.Trigger, { asChild: true, children: children }), _jsx(Tooltip.Portal, { children: _jsx(Tooltip.Content, { side: "right", sideOffset: 10, className: "z-50 rounded-md bg-foreground px-2.5 py-1.5 text-[13px] font-medium text-white shadow-menu max-lg:hidden", children: name }) })] }));
};
