import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ArrowLeft, ArrowRight, Check, Download } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { cellsOf, COLUMNS, NUMBERS, transactions, transactionsCsv, } from '@/closing/transactions';
import { Alert, Button, Card, linkStyle, Select } from '@/components/ui';
import { round2 } from '@/data/operations';
import { cn } from '@/lib/cn';
import { capital, day, money, number, requestName, word } from '@/lib/format';
import { href } from '@/lib/router';
import { saveFile } from '@/lib/save-file';
import { Layout } from './Layout';
import { NoData } from './NoData';
import { PeriodPicker } from './PeriodPicker';
const SHOWN = 10;
/** One row per purchase, also the ones that were rejected and never paid. */
export function Reports() {
    const { t } = useTranslation();
    const { model, work, view, setView } = useApp();
    const { fleetId, period } = view;
    const [saved, setSaved] = useState(null);
    const list = useMemo(() => transactions(model, work.requests, period, fleetId), [model, work.requests, period, fleetId]);
    const words = {
        column: (c) => t(`reports.columns.${c}`),
        id: requestName,
        fuel: (code) => capital(word('fuel', code)),
        decision: (d) => t(`state.${d}`),
        papers: (p) => Array.isArray(p)
            ? p.map((r) => t(`reason.${r}`)).join('. ')
            : t({ match: 'reports.match', solved: 'reports.solved', none: 'reports.noPapers' }[p]),
    };
    const active = new Set([...model.purchases.map((p) => p.op.fleetId), ...work.requests.map((r) => model.look.cards.get(r.cardId)?.fleetId)]);
    const fleets = model.data.fleets.filter((f) => active.has(f.id));
    const charged = round2(list.reduce((s, x) => s + (x.charged ?? 0), 0));
    const rejected = list.filter((x) => !x.paid).length;
    const file = `${t('reports.file')}_${period.from}_${period.to}.csv`;
    const download = async () => setSaved({ ok: await saveFile(file, transactionsCsv(list, words)), file });
    const shown = (x, c, value) => {
        if (value == null || value === '')
            return _jsx("span", { className: "text-subtle-foreground", children: "\u2014" });
        if (c === 'day')
            return day(x.at);
        if (c === 'amount' || c === 'charged')
            return money(Number(value));
        if (typeof value === 'number')
            return number(value);
        if (c !== 'id')
            return value;
        return _jsx("a", { className: linkStyle, href: href(`admin/cargas/${encodeURIComponent(x.id)}`), children: value });
    };
    return (_jsxs(Layout, { section: "reports", children: [_jsxs("div", { children: [_jsx("h1", { tabIndex: -1, children: t('nav.reports') }), _jsx("p", { className: "text-subtle-foreground", children: t('reports.intro') })] }), _jsxs(Card, { className: "grid gap-5 shadow-card", children: [_jsxs("div", { children: [_jsx("h2", { children: t('reports.title') }), _jsx("p", { className: "text-subtle-foreground", children: t('reports.text') })] }), _jsxs("div", { className: "flex flex-wrap items-start gap-x-4 gap-y-3", children: [_jsx(PeriodPicker, {}), _jsxs(Select, { id: "report-fleet", label: t('period.fleet'), className: "max-md:w-full", value: fleetId, onChange: (e) => setView({ fleetId: e.target.value }), children: [_jsx("option", { value: "", children: t('period.allFleets') }), fleets.map((f) => (_jsx("option", { value: f.id, children: f.name }, f.id)))] })] }), list.length > 0 && _jsxs("div", { className: "flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t pt-4", children: [_jsxs("p", { className: "tabular-nums", children: [_jsx("b", { className: "text-base font-semibold", children: t('reports.count', { count: list.length, n: number(list.length) }) }), ' · ', t('reports.charged', { amount: money(charged) }), rejected > 0 && ` · ${t('reports.rejected', { count: rejected, n: number(rejected) })}`] }), _jsxs(Button, { onClick: download, className: "max-md:w-full", children: [_jsx(Download, { className: "size-[18px]", strokeWidth: 1.5, "aria-hidden": true }), t('reports.export')] })] }), _jsxs("div", { role: "status", className: "empty:hidden", children: [saved?.ok && (_jsxs("p", { className: "flex items-center gap-1.5 text-success", children: [_jsx(Check, { className: "size-4", "aria-hidden": true }), t('closing.saved', { file: saved.file })] })), saved && !saved.ok && _jsx(Alert, { tone: "warning", title: t('reports.notSaved') })] })] }), list.length === 0 ? (_jsx(NoData, {})) : (_jsxs("section", { className: "grid min-w-0 gap-3", children: [_jsxs("div", { children: [_jsx("h2", { children: t('reports.preview') }), _jsx("p", { children: t('reports.rowText') }), _jsx("p", { className: "text-subtle-foreground", children: t(list.length > SHOWN ? 'reports.previewText' : 'reports.previewAll', { n: Math.min(SHOWN, list.length), total: number(list.length), columns: COLUMNS.length }) })] }), _jsx(Sideways, { label: t('reports.preview'), children: _jsxs("table", { className: "w-max border-collapse", children: [_jsx("thead", { children: _jsx("tr", { className: "border-b text-left text-xs text-muted-foreground", children: COLUMNS.map((c) => (_jsx("th", { className: cn('p-3 font-semibold whitespace-nowrap', NUMBERS.includes(c) && 'text-right'), children: words.column(c) }, c))) }) }), _jsx("tbody", { children: list.slice(0, SHOWN).map((x) => {
                                        const cells = cellsOf(x, words);
                                        return (_jsx("tr", { className: "border-b last:border-b-0", children: COLUMNS.map((c) => (_jsx("td", { className: cn('px-3 py-2.5 whitespace-nowrap tabular-nums', NUMBERS.includes(c) && 'text-right', c === 'decision' && !x.paid && 'font-semibold text-destructive'), children: shown(x, c, cells[c]) }, c))) }, x.id));
                                    }) })] }) })] }))] }));
}
/** A table wider than the screen: its edge fades where it goes on, and a button moves it. */
function Sideways({ label, children }) {
    const { t } = useTranslation();
    const box = useRef(null);
    const [side, setSide] = useState('fits');
    useEffect(() => {
        const el = box.current;
        const look = () => {
            const left = el.scrollWidth - el.clientWidth;
            setSide(left < 2 ? 'fits' : el.scrollLeft < left - 2 ? 'more' : 'end');
        };
        look();
        const size = new ResizeObserver(look);
        size.observe(el);
        size.observe(el.firstElementChild);
        el.addEventListener('scroll', look, { passive: true });
        return () => {
            size.disconnect();
            el.removeEventListener('scroll', look);
        };
    }, []);
    const Arrow = side === 'end' ? ArrowLeft : ArrowRight;
    const move = () => box.current.scrollTo({ left: side === 'end' ? 0 : box.current.scrollLeft + box.current.clientWidth * 0.8, behavior: 'smooth' });
    return (_jsxs("div", { className: "grid min-w-0 gap-2", children: [side !== 'fits' && (_jsxs(Button, { variant: "secondary", size: "small", className: "justify-self-end", onClick: move, children: [side === 'end' && _jsx(Arrow, { className: "size-4", "aria-hidden": true }), t(side === 'end' ? 'reports.firstColumns' : 'reports.moreColumns'), side === 'more' && _jsx(Arrow, { className: "size-4", "aria-hidden": true })] })), _jsxs("div", { className: "relative min-w-0", children: [_jsx("div", { ref: box, tabIndex: 0, role: "region", "aria-label": label, className: "overflow-x-auto rounded-xl border bg-card", children: children }), side === 'more' && (_jsx("div", { "aria-hidden": true, className: "pointer-events-none absolute inset-y-px right-px w-14 rounded-r-xl bg-linear-to-r from-transparent to-foreground/15" }))] })] }));
}
