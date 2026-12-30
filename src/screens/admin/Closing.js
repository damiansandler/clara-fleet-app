import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Check, Download, Undo2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { ACCOUNTS, entries, entriesCsv } from '@/closing/entries';
import { claims } from '@/closing/claims';
import { nextNumber, standing } from '@/closing/exports';
import { closingLists, daysWaiting, notesOf, waitsFor } from '@/closing/pending';
import { Actions, Alert, Badge, Button, Card, Dialog, InfoTip, linkStyle, LinkButton, Plate, Simulated } from '@/components/ui';
import { round2 } from '@/data/operations';
import { cn } from '@/lib/cn';
import { day, dayHour, longDate, money, number, requestName } from '@/lib/format';
import { go, href, withReturn } from '@/lib/router';
import { saveFile } from '@/lib/save-file';
import { AskReceipt } from './AskReceipt';
import { GiveBack } from './GiveBack';
import { Layout } from './Layout';
import { NoData } from './NoData';
import { PeriodPicker } from './PeriodPicker';
const FIRST = 5;
const total = (list) => round2(list.reduce((s, x) => s + x.amount, 0));
export function Closing() {
    const { t } = useTranslation();
    const { model, view } = useApp();
    const lists = useMemo(() => closingLists(model, view.period), [model, view.period]);
    return (_jsxs(Layout, { section: "closing", children: [_jsxs("div", { className: "flex flex-wrap items-end justify-between gap-x-6 gap-y-3", children: [_jsxs("div", { className: "flex-[1_1_300px]", children: [_jsx("h1", { tabIndex: -1, children: t('nav.closing') }), _jsx("p", { className: "text-subtle-foreground", children: t('closing.intro') })] }), _jsx(PeriodPicker, {})] }), _jsx(Ready, { purchases: lists.ready, outside: lists.readyOutside }), _jsx(History, {}), _jsx(ToClaim, {}), _jsx(Pending, { title: t('dashboard.review'), text: t('closing.reviewText'), purchases: lists.review, filter: "review" }), _jsx(Pending, { title: t('dashboard.documents'), text: t('closing.documentsText'), purchases: lists.waiting.filter((p) => waitsFor(p) === 'documents'), filter: "documents" }), _jsx(Pending, { title: t('closing.charge'), text: t('closing.chargeText'), purchases: lists.waiting.filter((p) => waitsFor(p) === 'charge'), filter: "charge" })] }));
}
function Ready({ purchases, outside }) {
    const { t } = useTranslation();
    const { model, view, work, addExport } = useApp();
    const [seeing, setSeeing] = useState(false);
    const [saved, setSaved] = useState(null);
    const lines = useMemo(() => entries(model, view.period), [model, view.period]);
    const account = (l) => t(`closing.accounts.${l.account}`);
    const csv = () => entriesCsv(lines, {
        columns: t('closing.columns', { returnObjects: true }),
        id: requestName,
        account: (l) => (l.adjustment ? t('closing.adjustment', { account: account(l) }) : account(l)),
    });
    const file = `${t('closing.file')}_${view.period.from}_${view.period.to}_${nextNumber(work.exports)}.csv`;
    const count = purchases.length;
    const again = purchases.filter((p) => p.exported).length;
    // Only what was really downloaded leaves the list.
    const save = async () => {
        const text = csv();
        const ok = await saveFile(file, text);
        setSaved({ ok, file, count });
        if (ok)
            addExport(file, text);
    };
    const sums = Object.keys(ACCOUNTS).flatMap((a) => {
        const own = lines.filter((l) => l.account === a);
        return own.length ? [{ account: a, amount: total(own) }] : [];
    });
    const row = 'flex justify-between gap-4 border-t py-2';
    return (_jsxs(Card, { className: "grid gap-4 shadow-card", children: [_jsxs("div", { className: "flex flex-wrap items-start justify-between gap-x-6 gap-y-3", children: [_jsxs("div", { className: "flex-[1_1_280px]", children: [_jsx("h2", { children: t('closing.ready') }), _jsx("p", { className: "text-subtle-foreground", children: t('closing.readyText') })] }), purchases.length > 0 && (_jsxs("div", { className: "flex flex-wrap items-center gap-x-4 gap-y-2", children: [_jsx(LinkButton, { onClick: () => setSeeing(true), children: t('closing.see') }), _jsxs(Button, { onClick: save, children: [_jsx(Download, { className: "size-[18px]", strokeWidth: 1.5, "aria-hidden": true }), t('closing.download')] })] }))] }), count > 0 && _jsx("p", { className: "-mt-1", children: t('closing.what', { count, n: number(count) }) }), purchases.length === 0 ? (outside > 0 ? _jsx(NoData, { title: t('closing.readyNone') }) : _jsx("p", { children: t('closing.readyNone') })) : (_jsxs("div", { className: "grid gap-x-10 gap-y-4 md:grid-cols-[auto_minmax(0,1fr)]", children: [_jsxs("div", { className: "grid content-start gap-1 tabular-nums", children: [_jsx("span", { className: "text-[28px]/[34px] font-bold", children: number(purchases.length) }), _jsx("b", { className: "text-[15px] font-semibold", children: money(total(purchases)) })] }), _jsxs("div", { children: [_jsxs("dl", { className: "tabular-nums md:-mt-2", children: [sums.map((s) => (_jsxs("div", { className: cn(row, 'first:border-t-0'), children: [_jsxs("dt", { children: [account(s), " ", _jsx("span", { className: "text-[13px] text-subtle-foreground", children: ACCOUNTS[s.account] })] }), _jsx("dd", { className: "whitespace-nowrap", children: money(s.amount) })] }, s.account))), _jsxs("div", { className: cn(row, 'font-semibold'), children: [_jsx("dt", { children: t('closing.sum') }), _jsx("dd", { children: money(total(lines) + 0) })] })] }), _jsx("p", { className: "text-[13px] text-subtle-foreground", children: t('closing.accountsNote') })] })] })), _jsxs("div", { role: "status", className: "grid gap-3 empty:hidden", children: [saved?.ok && (_jsxs("p", { className: "flex items-start gap-1.5 text-success", children: [_jsx(Check, { className: "mt-0.5 size-4 shrink-0", "aria-hidden": true }), _jsx("span", { className: "min-w-0 break-words", children: t('closing.saved', { file: saved.file, count: saved.count, n: number(saved.count) }) })] })), saved && !saved.ok && _jsx(Alert, { tone: "warning", title: t('closing.notSaved') })] }), again > 0 && _jsx(Alert, { tone: "warning", title: t('exports.again', { count: again, n: number(again) }) }), outside > 0 && _jsx(Alert, { tone: "info", title: t('closing.outside', { count: outside, n: number(outside) }) }), purchases.length > 0 && _jsx(Simulated, { children: t('closing.simulated') }), _jsx(Dialog, { open: seeing, onClose: () => setSeeing(false), title: file, closable: true, children: seeing && _jsx(Preview, { text: csv(), lines: lines.length }) })] }));
}
/** The whole file, to read it or to copy it where a download isn't allowed. */
function Preview({ text, lines }) {
    const { t } = useTranslation();
    const [copied, setCopied] = useState(null);
    return (_jsxs(_Fragment, { children: [_jsx("p", { className: "text-subtle-foreground", children: t('closing.preview', { count: lines, n: number(lines) }) }), _jsx("textarea", { readOnly: true, "aria-label": t('closing.see'), value: text, wrap: "off", className: "h-80 w-full resize-none rounded-md border bg-muted p-3 font-mono text-xs" }), _jsxs(Actions, { children: [_jsx("span", { role: "status", className: "self-center text-[13px]", children: copied != null && t(copied ? 'closing.copied' : 'closing.notCopied') }), _jsx(Button, { variant: "secondary", onClick: () => navigator.clipboard?.writeText(text).then(() => setCopied(true), () => setCopied(false)) ?? setCopied(false), children: t('closing.copy') })] })] }));
}
/** The files already downloaded, from the last one. Each can be downloaded again, just as it was. */
function History() {
    const { t } = useTranslation();
    const { work } = useApp();
    const [failed, setFailed] = useState(false);
    if (!work.exports.length)
        return null;
    const cell = 'md:px-3 md:py-2.5';
    return (_jsxs("section", { className: "grid gap-3", children: [_jsxs("div", { children: [_jsx("h2", { children: t('exports.title') }), _jsx("p", { className: "text-subtle-foreground", children: t('exports.text') })] }), _jsxs("table", { className: "w-full border-collapse max-md:block", children: [_jsx("thead", { className: "max-md:hidden", children: _jsxs("tr", { className: "border-b text-left text-xs text-muted-foreground", children: [_jsx("th", { className: "p-3 font-semibold", children: t('exports.file') }), _jsx("th", { className: "p-3 text-right font-semibold", children: t('exports.count') }), _jsx("th", { className: "p-3 text-right font-semibold", children: t('purchases.amount') }), _jsx("th", { className: "p-3", children: _jsx("span", { className: "sr-only", children: t('exports.actions') }) })] }) }), _jsx("tbody", { className: "max-md:grid max-md:gap-2", children: [...work.exports].reverse().map((e) => {
                            const left = standing(e).length;
                            return (_jsxs("tr", { className: "max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-3 max-md:gap-y-1.5 max-md:rounded-xl max-md:border max-md:px-4 max-md:py-3.5 md:border-b", children: [_jsxs("td", { className: cn(cell, 'max-md:col-span-2'), children: [_jsx("b", { className: "font-semibold break-all", children: e.file }), _jsx("div", { className: "text-[13px] text-subtle-foreground tabular-nums", children: t('exports.by', { date: dayHour(e.at), who: t('bar.admin') }) }), e.returned.length > 0 && (_jsx("div", { className: "mt-1", children: _jsx(Badge, { tone: "neutral", icon: Undo2, children: left ? t('exports.some', { count: e.returned.length, n: number(e.returned.length) }) : t('exports.all') }) }))] }), _jsxs("td", { className: cn(cell, 'whitespace-nowrap tabular-nums md:text-right'), children: [number(e.count), " ", _jsx("span", { className: "md:sr-only", children: t('exports.fillUps', { count: e.count }) })] }), _jsx("td", { className: cn(cell, 'text-right font-semibold whitespace-nowrap tabular-nums'), children: money(e.amount) }), _jsx("td", { className: cn(cell, 'max-md:col-span-2'), children: _jsxs("div", { className: "flex flex-wrap items-center gap-2 md:justify-end", children: [_jsx(Button, { variant: "secondary", size: "small", "aria-label": `${t('exports.download')}: ${t('exports.number', { n: e.n })}`, onClick: async () => setFailed(!(await saveFile(e.file, e.text))), children: t('exports.download') }), left > 0 && _jsx(GiveBack, { n: e.n, count: left })] }) })] }, e.n));
                        }) })] }), _jsx("div", { role: "status", className: "empty:hidden", children: failed && _jsx(Alert, { tone: "warning", title: t('reports.notSaved') }) })] }));
}
/** What the station still owes. The entries are already booked: this is so that no claim gets forgotten. */
function ToClaim() {
    const { t } = useTranslation();
    const { model, work, setRefunded } = useApp();
    const all = useMemo(() => claims(model, work.refunds), [model, work.refunds]);
    if (!all.length)
        return null;
    const open = all.filter((c) => !c.returned);
    const cell = 'md:px-3 md:py-2.5';
    return (_jsxs("section", { className: "grid gap-3", children: [_jsxs("div", { children: [_jsxs("h2", { children: [t('claims.title'), " ", _jsx("span", { className: "tabular-nums", children: number(open.length) }), open.length > 0 && _jsxs("span", { className: "font-normal text-subtle-foreground", children: [" \u00B7 ", money(total(open))] })] }), _jsx("p", { className: "text-subtle-foreground", children: t('claims.text') })] }), _jsxs("table", { className: "w-full border-collapse max-md:block", children: [_jsx("thead", { className: "max-md:hidden", children: _jsxs("tr", { className: "border-b text-left text-xs text-muted-foreground", children: [_jsx("th", { className: "p-3 font-semibold", children: t('purchases.purchase') }), _jsx("th", { className: "p-3 font-semibold", children: t('fleet.station') }), _jsx("th", { className: "p-3 font-semibold", children: t('claims.pending') }), _jsx("th", { className: "p-3 text-right font-semibold", children: t('purchases.amount') }), _jsx("th", { className: "p-3", children: _jsx("span", { className: "sr-only", children: t('claims.returned') }) })] }) }), _jsx("tbody", { className: "max-md:grid max-md:gap-2", children: all.map(({ purchase: { op }, amount, days, returned }) => (_jsxs("tr", { className: "max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-3 max-md:gap-y-1.5 max-md:rounded-xl max-md:border max-md:px-4 max-md:py-3.5 md:border-b", children: [_jsxs("td", { className: cell, children: [_jsx("a", { href: href(withReturn(`admin/cargas/${encodeURIComponent(op.id)}`)), className: linkStyle, children: requestName(op.id) }), ' ', _jsx("span", { className: "text-[13px] text-subtle-foreground tabular-nums", children: day(op.at) })] }), _jsx("td", { className: cn(cell, 'max-md:order-3'), children: _jsx("a", { href: href(withReturn(`admin/estaciones/${encodeURIComponent(op.siteId)}`)), className: linkStyle, children: model.look.sites.get(op.siteId)?.name ?? op.siteId }) }), _jsx("td", { className: cn(cell, 'whitespace-nowrap tabular-nums max-md:order-4 max-md:text-right'), children: returned ? (_jsx(Badge, { tone: "success", icon: Check, children: t('claims.done') })) : days ? (t('closing.days', { count: days, n: number(days) })) : (t('closing.today')) }), _jsx("td", { className: cn(cell, 'text-right font-semibold whitespace-nowrap tabular-nums'), children: money(amount) }), _jsx("td", { className: cn(cell, 'text-right max-md:order-5 max-md:col-span-2 max-md:text-left'), children: _jsx(Button, { variant: "secondary", size: "small", "aria-label": `${t(returned ? 'claims.undo' : 'claims.returned')}: ${requestName(op.id)}`, onClick: () => setRefunded(op.id, !returned), children: t(returned ? 'claims.undo' : 'claims.returned') }) })] }, op.id))) })] })] }));
}
/** What stops the closing, with the oldest first. The period doesn't hide any of it. */
function Pending({ title, text, purchases, filter }) {
    const { t } = useTranslation();
    const { model, setView } = useApp();
    const shown = purchases.slice(0, FIRST);
    const cell = 'md:px-3 md:py-2.5';
    return (_jsxs("section", { className: "grid gap-3", children: [_jsxs("div", { children: [_jsxs("h2", { children: [title, " ", _jsx("span", { className: "tabular-nums", children: number(purchases.length) }), purchases.length > 0 && _jsxs("span", { className: "font-normal text-subtle-foreground", children: [" \u00B7 ", money(total(purchases))] })] }), _jsxs("p", { className: "text-subtle-foreground", children: [text, " ", t('closing.always')] })] }), purchases.length === 0 ? (_jsx("p", { children: t('closing.none') })) : (_jsxs("table", { className: "w-full border-collapse max-md:block", children: [_jsx("thead", { className: "max-md:hidden", children: _jsxs("tr", { className: "border-b text-left text-xs text-muted-foreground", children: [_jsx("th", { className: "p-3 font-semibold", children: t('purchases.purchase') }), _jsx("th", { className: "p-3 font-semibold", children: t('fleet.vehicle') }), _jsx("th", { className: "p-3 font-semibold", children: t('why.label') }), _jsx("th", { className: "px-3 py-1 font-semibold", children: _jsxs("span", { className: "flex items-center", children: [t('closing.waitingFor'), _jsx(InfoTip, { what: t('closing.waitingFor'), children: t('closing.waitingInfo', { date: longDate(model.closing) }) })] }) }), _jsx("th", { className: "p-3 text-right font-semibold", children: t('purchases.amount') })] }) }), _jsx("tbody", { className: "max-md:grid max-md:gap-2", children: shown.map((p) => {
                            const path = `admin/cargas/${encodeURIComponent(p.op.id)}`;
                            const vehicle = p.settled.vehicleId ? model.look.vehicles.get(p.settled.vehicleId) : null;
                            const days = daysWaiting(p.op.at, model.closing);
                            return (_jsxs("tr", { onClick: () => go(path), className: "cursor-pointer hover:bg-accent max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-3 max-md:gap-y-1.5 max-md:rounded-xl max-md:border max-md:px-4 max-md:py-3.5 md:border-b", children: [_jsxs("td", { className: cell, children: [_jsx("a", { href: href(path), className: linkStyle, onClick: (e) => e.stopPropagation(), children: requestName(p.op.id) }), ' ', _jsx("span", { className: "text-[13px] text-subtle-foreground tabular-nums", children: day(p.op.at) })] }), _jsx("td", { className: cn(cell, 'max-md:order-3'), children: vehicle ? _jsx(Plate, { children: vehicle.plate }) : _jsx("span", { className: "text-subtle-foreground", children: t('detail.noVehicle') }) }), _jsxs("td", { className: cn(cell, 'max-md:order-5 max-md:col-span-2'), children: [notesOf(p).map((r) => t(`reason.${r}`)).join('. '), filter === 'documents' && _jsx("div", { className: "mt-1.5", children: _jsx(AskReceipt, { purchase: p }) })] }), _jsx("td", { className: cn(cell, 'whitespace-nowrap tabular-nums max-md:order-4 max-md:text-right'), children: days ? t('closing.days', { count: days, n: number(days) }) : t('closing.today') }), _jsx("td", { className: cn(cell, 'text-right font-semibold whitespace-nowrap tabular-nums'), children: money(p.amount) })] }, p.op.id));
                        }) })] })), purchases.length > shown.length && (_jsx(LinkButton, { className: "justify-self-start", onClick: () => {
                    setView({ state: filter, reason: '', fleetId: '' });
                    go('admin/cargas');
                }, children: t('closing.seeAll', { n: number(purchases.length) }) }))] }));
}
