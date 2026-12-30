import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { StateBadge } from '@/components/state-badge';
import { LinkButton, linkStyle } from '@/components/ui';
import { cn } from '@/lib/cn';
import { dayHour, money, number, requestName } from '@/lib/format';
import { href } from '@/lib/router';
const FIRST = 5;
/** The purchases of one vehicle or one driver, from the newest to the oldest. */
export function Movements({ purchases, from }) {
    const { t } = useTranslation();
    const { model } = useApp();
    const [all, setAll] = useState(false);
    const list = [...purchases].reverse();
    const shown = all ? list : list.slice(0, FIRST);
    const sub = 'text-[13px] text-subtle-foreground';
    if (!list.length)
        return _jsx("p", { className: "text-subtle-foreground", children: t('person.noMovements') });
    return (_jsxs("div", { className: "grid gap-1", children: [_jsx("ul", { className: "tabular-nums", children: shown.map((p) => (_jsxs("li", { className: "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 border-t py-2 first:border-t-0", children: [_jsx("a", { href: href(`admin/cargas/${encodeURIComponent(p.op.id)}?${from}`), className: cn(linkStyle, 'justify-self-start py-0'), children: requestName(p.op.id) }), _jsx("b", { className: "text-right font-semibold", children: money(p.amount) }), _jsxs("span", { className: sub, children: [dayHour(p.op.at), " \u00B7 ", model.look.sites.get(p.op.siteId)?.name ?? p.op.siteId] }), _jsx("span", { className: "justify-self-end", children: _jsx(StateBadge, { state: p.state }) })] }, p.op.id))) }), list.length > FIRST && !all && (_jsx(LinkButton, { className: "justify-self-start", onClick: () => setAll(true), children: t('closing.seeAll', { n: number(list.length) }) }))] }));
}
