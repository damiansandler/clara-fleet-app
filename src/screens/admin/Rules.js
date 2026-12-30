import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Ban, Bell } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { Alert, Badge, Button, LinkButton, linkStyle, Select } from '@/components/ui';
import { cn } from '@/lib/cn';
import { day, list, longDate, money, moneyShort, number, requestName, word } from '@/lib/format';
import { go, href } from '@/lib/router';
import { changeKey, originalValue } from '@/rules/changes';
import { EXCEPTIONS } from '@/rules/exception';
import { EDITABLE, fleetsWithRules, GROUPS, rulesOf } from '@/rules/overview';
import { policiesOn } from '@/rules/policies';
import { Layout } from './Layout';
import { LimitDialog } from './LimitDialog';
import { RuleDialog, showRuleValue } from './RuleDialog';
export function Rules({ fleetId, rule, from }) {
    const { t } = useTranslation();
    const { model, original, work, resetLimits, setStations } = useApp();
    const [editing, setEditing] = useState(null);
    const fleets = fleetsWithRules(model);
    const fleet = fleets.find((f) => f.id === fleetId) ?? fleets[0];
    useEffect(() => {
        if (rule)
            document.getElementById(`rule-${rule}`)?.scrollIntoView({ block: 'center' });
    }, [rule]);
    if (!fleet) {
        return (_jsxs(Layout, { section: "rules", children: [_jsx("h1", { tabIndex: -1, children: t('nav.rules') }), _jsx("p", { children: t('rules.noFleets') })] }));
    }
    const rows = rulesOf(model, fleet.id);
    const changed = model.data.cards.filter((c) => c.fleetId === fleet.id && c.id in work.limits);
    const today = model.closing.slice(0, 10);
    const files = original.data.policies;
    /** What the rule said in the files, if the Admin changed it */
    const before = (code) => {
        if (code === 'blocked-site') {
            const touched = model.data.sites.some((s) => changeKey(fleet.id, s.id) in work.rules.sites);
            if (!touched)
                return null;
            const sites = policiesOn(files, fleet.id, 'blocked_site', today);
            return list(sites.map((p) => model.look.sites.get(p.value)?.name ?? p.value)) || t('rules.none');
        }
        const rules = EDITABLE[code] ?? [];
        if (!rules.some((r) => changeKey(fleet.id, r) in work.rules.values))
            return null;
        return rules
            .flatMap((r) => {
            const value = originalValue(files, fleet.id, r, today);
            return value == null ? [] : [showRuleValue(r, value)];
        })
            .join(' – ');
    };
    const resetStations = () => setStations([fleet.id], Object.fromEntries(model.data.sites
        .filter((s) => changeKey(fleet.id, s.id) in work.rules.sites)
        .map((s) => [s.id, policiesOn(files, fleet.id, 'blocked_site', today).some((p) => p.value === s.id)])));
    const table = (group) => {
        const own = rows.filter((r) => GROUPS[group].includes(r.code));
        return own.length > 0 && (_jsxs("section", { children: [_jsx("h2", { children: t(`rules.group.${group}`) }), _jsxs("table", { className: "mt-1 w-full border-collapse max-md:mt-3 max-md:block", children: [_jsx("thead", { className: "max-md:hidden", children: _jsxs("tr", { className: "border-b text-left text-xs text-muted-foreground", children: [_jsx("th", { className: "w-[26%] p-3 font-semibold", children: t('rules.rule') }), _jsx("th", { className: "p-3 font-semibold", children: t('rules.what') }), _jsx("th", { className: "w-32 p-3 font-semibold", children: t('rules.does') }), _jsx("th", { className: "w-36 p-3 font-semibold", children: t('rules.exception') }), _jsx("th", { className: "w-32 p-3", children: _jsx("span", { className: "sr-only", children: t('rules.change') }) })] }) }), _jsx("tbody", { className: "max-md:grid max-md:gap-2", children: own.map((r) => {
                                const { what, note, link } = describe(t, r, model, fleet.id, work.limits);
                                const edited = before(r.code);
                                const canChange = r.code === 'card-limit' || r.code === 'blocked-site' || r.code in EDITABLE;
                                return (_jsxs("tr", { id: `rule-${r.code}`, className: cn('max-md:grid max-md:gap-2 max-md:rounded-xl max-md:border max-md:px-4 max-md:py-3.5 md:border-b md:[&>td]:px-3 md:[&>td]:py-3', r.code === rule && 'bg-accent md:[&>td:first-child]:shadow-[inset_4px_0_#0853b6]'), children: [_jsxs("td", { children: [_jsx("b", { className: "font-semibold", children: t(`rules.name.${r.code}`) }), r.source === 'app' && _jsx("div", { className: "text-[13px] text-subtle-foreground", children: t('rules.byApp') })] }), _jsxs("td", { children: [what, link && (_jsx("div", { className: "text-[13px]", children: _jsx("a", { href: href(link.path), className: linkStyle, children: link.text }) })), edited != null ? (_jsxs("div", { className: "text-[13px] font-medium text-info", children: [t('rules.edited', { value: edited }), r.code === 'blocked-site' && (_jsx(LinkButton, { className: "ml-2", onClick: resetStations, children: t('ruleEdit.original') }))] })) : (note && _jsx("div", { className: "text-[13px] text-subtle-foreground", children: note }))] }), _jsx("td", { children: r.action === 'reject' ? (_jsx(Badge, { tone: "destructive", icon: Ban, children: t('rules.rejects') })) : (_jsx(Badge, { tone: "warning", icon: Bell, children: t('rules.warns') })) }), _jsxs("td", { className: r.action === 'warn' ? 'text-subtle-foreground max-md:hidden' : undefined, children: [_jsxs("span", { className: "text-[13px] text-subtle-foreground md:hidden", children: [t('rules.exception'), " "] }), t(r.action === 'warn' ? 'rules.notNeeded' : EXCEPTIONS.includes(r.code) ? 'rules.yes' : 'rules.no')] }), _jsx("td", { className: "md:text-right", children: canChange && (_jsx(Button, { variant: "secondary", size: "small", "aria-label": r.code === 'card-limit' ? t('rules.changeLimit') : t('rules.changeOf', { rule: t(`rules.name.${r.code}`) }), onClick: () => setEditing(r.code), children: t('rules.change') })) })] }, r.code));
                            }) })] })] }, group));
    };
    return (_jsxs(Layout, { section: "rules", children: [_jsxs("div", { className: "grid gap-2", children: [from && (_jsx("a", { href: href(`admin/cargas/${encodeURIComponent(from)}`), className: cn(linkStyle, 'justify-self-start'), children: t('rules.backTo', { id: requestName(from) }) })), _jsxs("div", { className: "flex flex-wrap items-start justify-between gap-x-6 gap-y-3", children: [_jsxs("div", { className: "flex-[1_1_300px]", children: [_jsx("h1", { tabIndex: -1, children: t('nav.rules') }), _jsx("p", { className: "text-subtle-foreground", children: t('rules.intro') })] }), _jsx(Select, { id: "rules-fleet", label: t('period.fleet'), className: "max-md:w-full", value: fleet.id, onChange: (e) => go(`admin/reglas?flota=${encodeURIComponent(e.target.value)}`), children: fleets.map((f) => (_jsx("option", { value: f.id, children: f.name }, f.id))) })] })] }), _jsxs("ul", { className: "flex flex-wrap gap-x-6 gap-y-2 text-subtle-foreground", children: [_jsxs("li", { className: "flex flex-wrap items-center gap-2", children: [_jsx(Badge, { tone: "destructive", icon: Ban, children: t('rules.rejects') }), " ", t('rules.rejectText')] }), _jsxs("li", { className: "flex flex-wrap items-center gap-2", children: [_jsx(Badge, { tone: "warning", icon: Bell, children: t('rules.warns') }), " ", t('rules.warnText')] })] }), Object.keys(GROUPS).map(table), changed.length > 0 && (_jsxs(Alert, { tone: "info", title: t('rules.changed', { count: changed.length, n: number(changed.length) }), children: [changed.map((c) => (_jsx("p", { children: t('rules.changedItem', {
                            card: c.id,
                            now: money(work.limits[c.id]),
                            before: c.limit == null ? t('limit.none') : money(c.limit),
                        }) }, c.id))), _jsx(LinkButton, { className: "justify-self-start", onClick: () => resetLimits(changed.map((c) => c.id)), children: t('rules.original') })] })), _jsx("p", { className: "text-subtle-foreground", children: t('rules.footer', { date: longDate(model.closing) }) }), _jsx(LimitDialog, { fleetId: fleet.id, open: editing === 'card-limit', onClose: () => setEditing(null) }), _jsx(RuleDialog, { code: editing === 'card-limit' ? null : editing, fleet: fleet, onClose: () => setEditing(null) })] }));
}
/** The rule in words, with the value it has in the data. */
function describe(t, r, model, fleetId, limits) {
    const text = (key, values) => t(`rules.text.${key}`, { ...values });
    const isMoney = r.code === 'high-amount';
    const value = r.value == null ? '' : isMoney ? moneyShort(r.value) : number(r.value);
    const since = r.since && r.before != null
        ? t('rules.since', { date: day(r.since), value: isMoney ? moneyShort(r.before) : number(r.before) })
        : '';
    switch (r.code) {
        case 'card-limit': {
            const groups = new Map();
            for (const c of model.data.cards) {
                if (c.fleetId !== fleetId)
                    continue;
                const limit = limits[c.id] ?? c.limit;
                groups.set(limit, (groups.get(limit) ?? 0) + 1);
            }
            const note = [...groups]
                .sort((a, b) => b[1] - a[1] || (b[0] ?? 0) - (a[0] ?? 0))
                .map(([limit, count]) => limit == null
                ? text('cardsNoLimit', { count, n: number(count) })
                : text('cards', { count, n: number(count), amount: moneyShort(limit) }));
            return { what: text('card-limit'), note: list(note) };
        }
        case 'blocked-site':
            return { what: list((r.items ?? []).map((i) => i.name)) || t('rules.none') };
        // The rule says what it controls. Which ones are blocked or retired is seen, and changed, in their own list.
        case 'card-blocked':
        case 'vehicle-retired': {
            const count = r.items?.length ?? 0;
            const cards = r.code === 'card-blocked';
            const path = `admin/${cards ? 'tarjetas' : 'vehiculos'}?${new URLSearchParams({ flota: fleetId, estado: cards ? 'bloqueada' : 'retirado' })}`;
            return {
                what: text(r.code),
                note: count ? undefined : t(cards ? 'rules.none' : 'rules.noneVehicle'),
                link: count ? { path, text: text(cards ? 'cardsHere' : 'vehiclesHere', { count, n: number(count) }) } : undefined,
            };
        }
        case 'category':
            return {
                what: r.items?.length ? text('category', { list: list(r.items.map((i) => word('category', i.name))) }) : text('categoryAny'),
            };
        case 'tank-liters':
            return { what: r.value === 100 ? text('tank-liters-full') : text('tank-liters', { value }), note: since };
        case 'distance':
            return {
                what: text('distance', { value }),
                note: [r.extra == null ? '' : text('distanceAge', { value: number(r.extra) }), since].filter(Boolean).join(' '),
            };
        case 'efficiency': {
            const [min, max] = [r.value, r.extra].map((n) => (n == null ? null : number(n)));
            return { what: text(min && max ? 'efficiencyBoth' : min ? 'efficiencyMin' : 'efficiencyMax', { min, max }) };
        }
        case 'price':
            return { what: text('price'), note: text('priceNote') };
        case 'tank-tolerance':
            return { what: text('tank-tolerance', { value }), note: [text('tank-toleranceNote'), since].filter(Boolean).join(' ') };
        default:
            return { what: text(r.code, { value }), note: since };
    }
}
