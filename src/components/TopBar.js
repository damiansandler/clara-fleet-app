import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Building2, CircleHelp, CircleUserRound } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import logo from '@/assets/clara-symbol.png';
import { companyOf } from '@/data/company';
import { cn } from '@/lib/cn';
import { number } from '@/lib/format';
import { LanguageMenu } from './LanguageMenu';
import { Notifications } from './Notifications';
import { StateBadge } from './state-badge';
import { Dialog } from './ui';
export const Logo = () => {
    const { t } = useTranslation();
    return _jsx("img", { src: logo, alt: t('bar.logo'), width: 22, height: 22, className: "shrink-0" });
};
const action = 'flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-md px-2.5 hover:bg-accent data-[state=open]:bg-accent max-lg:w-11 max-lg:px-0 max-lg:hover:bg-white/12 max-lg:data-[state=open]:bg-white/12';
const icon = { className: 'size-[18px] shrink-0', strokeWidth: 1.5, 'aria-hidden': true };
/** `name`: who is using it, if it's someone in particular. `beside`: on a computer the logo is already in the menu on the left. */
export function TopBar({ role, name, beside }) {
    const { t } = useTranslation();
    return (_jsxs("header", { "aria-label": t('bar.label'), className: cn('flex h-13 items-center gap-3 border-b bg-sidebar px-3 text-white max-lg:border-sidebar-border max-lg:[&>*>:focus-visible]:outline-white lg:bg-card lg:pr-6 lg:pl-0 lg:text-foreground', beside && 'lg:col-start-2'), children: [_jsx("div", { className: cn('flex h-full shrink-0 items-center lg:w-13 lg:justify-center lg:bg-sidebar', beside && 'lg:hidden'), children: _jsx(Logo, {}) }), _jsx(CompanyName, { className: beside ? 'lg:pl-6' : 'lg:pl-3' }), _jsxs("div", { className: "ml-auto flex shrink-0 items-center lg:gap-1", children: [_jsx(LanguageMenu, { className: cn(action, 'lg:font-medium lg:text-link') }), role === 'admin' && _jsx(Notifications, { className: action }), _jsx(Help, {}), _jsx(UserName, { name: name || t(role === 'admin' ? 'bar.admin' : 'entry.driver') })] })] }));
}
function CompanyName({ className }) {
    const { t } = useTranslation();
    const { model } = useApp();
    const company = companyOf(model.data.fleets);
    const name = 'name' in company
        ? company.name
        : company.count
            ? t('bar.companies', { count: company.count, n: number(company.count) })
            : t('bar.noCompany');
    const initials = 'name' in company && name.split(' ').slice(0, 2).map((w) => w[0].toUpperCase()).join('');
    return (_jsxs("p", { className: cn('flex min-w-0 items-center gap-2.5 font-semibold', className), children: [_jsx("span", { "aria-hidden": true, className: "grid size-7 shrink-0 place-items-center rounded-full border border-border-strong bg-muted text-[11px] font-bold max-lg:hidden", children: initials || _jsx(Building2, { className: "size-3.5", strokeWidth: 1.5 }) }), _jsx("span", { className: "truncate max-lg:text-[13px]", title: name, children: name })] }));
}
function Help() {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const steps = t('help.steps', { returnObjects: true });
    const state = (badge, text) => (_jsxs("div", { className: "grid gap-x-3 gap-y-1 sm:grid-cols-[176px_minmax(0,1fr)]", children: [_jsx("dt", { children: badge }), _jsx("dd", { className: "text-muted-foreground", children: text })] }));
    return (_jsxs(_Fragment, { children: [_jsxs("button", { type: "button", className: action, "aria-label": t('bar.help'), "aria-haspopup": "dialog", onClick: () => setOpen(true), children: [_jsx(CircleHelp, { ...icon }), _jsx("span", { className: "max-lg:hidden", children: t('bar.help') })] }), _jsxs(Dialog, { open: open, onClose: () => setOpen(false), title: t('help.title'), closable: true, children: [_jsxs("section", { className: "grid gap-2", children: [_jsx("h3", { className: "font-semibold", children: t('help.try') }), _jsx("ol", { className: "grid list-decimal gap-1.5 pl-5", children: steps.map((s) => (_jsx("li", { children: s }, s))) })] }), _jsxs("section", { className: "grid gap-3 border-t pt-4", children: [_jsx("h3", { className: "font-semibold", children: t('help.states') }), _jsx("p", { className: "text-[13px] text-subtle-foreground", children: t('help.before') }), _jsx("dl", { className: "grid gap-3", children: ['approved', 'rejected', 'asked', 'granted', 'denied'].map((s) => (_jsx("div", { children: state(_jsx(StateBadge, { state: s }), t(`help.${s}`)) }, s))) }), _jsx("p", { className: "text-[13px] text-subtle-foreground", children: t('help.after') }), _jsx("dl", { className: "grid gap-3", children: ['review', 'waiting', 'ready', 'exported', 'void'].map((s) => (_jsx("div", { children: state(_jsx(StateBadge, { state: s }), t(`help.${s}`)) }, s))) })] })] })] }));
}
/** Who is using the app. It is changed from the strip of the demo, above. */
function UserName({ name }) {
    const { t } = useTranslation();
    return (_jsxs("p", { className: "flex min-w-0 items-center gap-1.5 px-2.5 max-lg:px-1.5 max-lg:text-[13px]", children: [_jsx(CircleUserRound, { ...icon, className: cn(icon.className, 'max-lg:hidden') }), _jsx("span", { className: "sr-only", children: t('bar.user') }), _jsx("span", { className: "max-w-44 truncate max-lg:max-w-24", title: name, children: name })] }));
}
