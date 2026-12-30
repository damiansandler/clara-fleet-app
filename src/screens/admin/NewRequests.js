import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useTranslation } from 'react-i18next';
import { findingTitle } from '@/components/finding-text';
import { RequestBadges } from '@/components/state-badge';
import { Card } from '@/components/ui';
import { useApp } from '@/app-state';
import { cn } from '@/lib/cn';
import { dayHour, money, requestName } from '@/lib/format';
import { href, withReturn } from '@/lib/router';
import { stageOf } from '@/rules/exception';
import { unpaid } from '@/rules/payment';
/** The requests made in the app, above the purchases of the files. Whoever waits for an answer goes first. */
export function NewRequests({ test }) {
    const { t } = useTranslation();
    const { model, work } = useApp();
    const list = unpaid(work.requests).filter(test).reverse();
    list.sort((a, b) => Number(stageOf(b) === 'asked') - Number(stageOf(a) === 'asked'));
    if (!list.length)
        return null;
    return (_jsxs(Card, { className: "grid gap-1 border-foreground shadow-card", children: [_jsx("h2", { children: t('person.newRequests') }), _jsx("ul", { className: "tabular-nums", children: list.map((r) => {
                    const asked = stageOf(r) === 'asked';
                    const why = r.decision.findings.filter((f) => f.action === 'reject').map((f) => findingTitle(t, f)).join('. ');
                    return (_jsxs("li", { className: "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-t py-2.5 first:border-t-0", children: [_jsxs("span", { className: "flex flex-wrap items-center gap-x-2 gap-y-1", children: [_jsx("b", { className: "font-semibold", children: money(r.amount) }), " ", _jsx(RequestBadges, { request: r })] }), _jsx("a", { href: href(withReturn(`admin/cargas/${encodeURIComponent(r.id)}`)), "aria-label": `${t(asked ? 'person.answer' : 'person.see')} ${requestName(r.id)}`, className: cn('inline-flex min-h-9 items-center justify-center rounded-md border border-link px-3 text-[13px] font-semibold max-md:min-h-11', asked ? 'bg-primary text-primary-foreground hover:bg-primary-hover' : 'bg-secondary text-secondary-foreground hover:bg-accent'), children: t(asked ? 'person.answer' : 'person.see') }), _jsx("span", { className: "col-span-2 text-[13px] text-subtle-foreground", children: [requestName(r.id), dayHour(r.at), model.look.sites.get(r.siteId)?.name ?? r.siteId, why].filter(Boolean).join(' · ') })] }, r.id));
                }) })] }));
}
