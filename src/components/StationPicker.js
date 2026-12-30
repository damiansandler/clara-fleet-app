import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Ban, Check, Clock, Minus } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { day, list, money, number, word } from '@/lib/format';
import { matches } from '@/lib/search';
import { blockedSites } from '@/rules/new-request';
import { priceOn } from '@/rules/prices';
import { Badge, Field } from './ui';
const SHOWN = 6;
/** One station already chosen. The others of its area, and a search for the rest, only when asked for. */
export function StationPicker(props) {
    const { t } = useTranslation();
    const { model } = useApp();
    const { site, fuel } = props;
    const [open, setOpen] = useState(false);
    const [text, setText] = useState('');
    const toggle = useRef(null);
    const blocked = useMemo(() => blockedSites(model, props.cardId), [model, props.cardId]);
    const others = props.stations.near.filter((s) => s.id !== site.id);
    const rest = props.stations.rest.filter((s) => s.id !== site.id);
    const found = text.trim() ? [...others, ...rest].filter((s) => matches(text, s.name, s.city)) : others;
    const cities = [...new Set(others.map((s) => s.city).filter(Boolean))];
    const about = (s) => {
        const p = priceOn(s, fuel, model.closing.slice(0, 10));
        const now = p?.agreed ?? p?.list;
        return (_jsxs(_Fragment, { children: [_jsx("b", { className: "block font-semibold", children: s.name }), _jsx("span", { className: "block text-[13px] text-subtle-foreground tabular-nums", children: now == null ? t('driver.noPrice') : `${t('units.perLiter', { price: money(now) })} · ${word('fuel', fuel)}` }), _jsx("span", { className: "mt-1.5 block", children: blocked.has(s.id) ? (_jsx(Badge, { tone: "destructive", icon: Ban, children: t('driver.blocked') })) : p?.agreed != null ? (_jsx(Badge, { tone: "success", icon: Check, children: p.agreedUntil ? t('driver.agreed', { date: day(p.agreedUntil) }) : t('driver.agreedOpen') })) : p?.expiredOn ? (_jsx(Badge, { tone: "neutral", icon: Clock, children: t('driver.expired', { date: day(p.expiredOn) }) })) : (_jsx(Badge, { tone: "neutral", icon: Minus, children: t('driver.notAgreed') })) })] }));
    };
    const pick = (id) => {
        props.onChange(id);
        setOpen(false);
        setText('');
        toggle.current?.focus();
    };
    return (_jsxs("section", { className: "grid gap-2", "aria-label": t('driver.station'), children: [_jsx("h2", { className: "text-[13px] font-semibold", children: t('driver.station') }), _jsx("div", { className: "rounded-lg border border-border-strong p-3", children: about(site) }), others.length + rest.length > 0 && (_jsx("button", { ref: toggle, type: "button", "aria-expanded": open, className: "min-h-11 justify-self-start text-left font-semibold text-link underline underline-offset-3", onClick: () => setOpen(!open), children: t(open ? 'driver.keepStation' : 'driver.changeStation') })), open && (_jsxs("div", { className: "grid gap-3 rounded-lg bg-muted p-3", children: [rest.length > 0 && (_jsx(Field, { id: "station-search", phone: true, type: "search", autoComplete: "off", label: t('driver.searchStation'), help: t('driver.searchStationHelp'), value: text, onChange: (e) => setText(e.target.value), 
                        // Enter looks for it. It doesn't send the request.
                        onKeyDown: (e) => e.key === 'Enter' && e.preventDefault() })), !text.trim() && others.length > 0 && (_jsx("h3", { className: "text-[13px] font-semibold", children: cities.length ? t('driver.othersIn', { cities: list(cities) }) : t('driver.others') })), _jsx("ul", { className: "grid gap-2", children: (text.trim() ? found.slice(0, SHOWN) : found).map((s) => (_jsx("li", { children: _jsx("button", { type: "button", className: "w-full rounded-lg border border-border-strong bg-card p-3 text-left hover:border-foreground", onClick: () => pick(s.id), children: about(s) }) }, s.id))) }), _jsx("p", { role: "status", className: "text-[13px] text-subtle-foreground empty:hidden", children: text.trim() && !found.length
                            ? t('driver.stationNotFound')
                            : text.trim() && found.length > SHOWN
                                ? t('resolve.vehicle.more', { count: found.length - SHOWN, n: number(found.length - SHOWN) })
                                : '' })] }))] }));
}
