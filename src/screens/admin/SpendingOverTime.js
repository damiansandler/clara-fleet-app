import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Check } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Area, Bar, CartesianGrid, ComposedChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card } from '@/components/ui';
import { cn } from '@/lib/cn';
import { capital, dateRange, day, longMonth, money, number, shortMonth } from '@/lib/format';
const axis = { fontSize: 12, fill: 'var(--muted-foreground)' };
export function SpendingOverTime({ data, period }) {
    const { t } = useTranslation();
    const [mode, setMode] = useState('daily');
    const range = dateRange(period.from, period.to);
    const { step } = data;
    /** Short, for the axis, and complete, with the year, for the rest */
    const mark = (from) => (step === 'month' ? shortMonth(from) : day(from));
    const name = (d) => (step === 'day' ? day(d.from) : step === 'week' ? dateRange(d.from, d.to) : longMonth(d.from));
    const top = data.overTime.reduce((a, b) => (b.amount > a.amount ? b : a));
    const accumulated = mode === 'accumulated';
    const short = (n) => (n >= 1000 ? t('units.thousand', { n: number(n / 1000, 1) }) : number(n, 0));
    return (_jsxs(Card, { className: "grid content-start gap-3", children: [_jsxs("div", { className: "flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2", children: [_jsx("h3", { className: "text-base font-semibold", children: t('dashboard.overTime') }), _jsx("div", { role: "group", "aria-label": t('dashboard.how'), className: "flex rounded-md border border-border-strong bg-accent p-0.5", children: ['daily', 'accumulated'].map((m) => (_jsxs("button", { type: "button", "aria-pressed": mode === m, onClick: () => setMode(m), className: cn('flex min-h-8 items-center gap-1 rounded-[10px] px-3 text-[13px] font-medium max-md:min-h-10', mode === m && 'bg-white font-semibold'), children: [mode === m && _jsx(Check, { className: "size-3.5", "aria-hidden": true }), t(m === 'daily' ? `dashboard.by.${step}` : 'dashboard.accumulated')] }, m))) })] }), _jsx("p", { className: "text-subtle-foreground tabular-nums", children: accumulated
                    ? t('dashboard.totalIn', { amount: money(data.total), range })
                    : t(`dashboard.top.${step}`, { when: name(top), amount: money(top.amount) }) }), _jsx("div", { role: "img", "aria-label": t('dashboard.chartLabel', { range }), className: "h-60 [&_*:focus]:outline-none", children: _jsx(ResponsiveContainer, { width: "100%", height: "100%", children: _jsxs(ComposedChart, { data: data.overTime, margin: { top: 8, right: 8, bottom: 0, left: 0 }, accessibilityLayer: false, children: [_jsx(CartesianGrid, { vertical: false, stroke: "var(--border)" }), _jsx(XAxis, { dataKey: "from", tickFormatter: mark, tick: axis, tickLine: false, axisLine: { stroke: 'var(--border-strong)' }, interval: "equidistantPreserveStart", minTickGap: 8 }), _jsx(YAxis, { tickFormatter: short, tick: axis, tickLine: false, axisLine: false, width: 58 }), _jsx(Tooltip, { cursor: accumulated ? { stroke: 'var(--foreground)' } : { fill: 'var(--accent)' }, content: ({ active, payload }) => {
                                    const d = active && payload?.[0]?.payload;
                                    if (!d)
                                        return null;
                                    return (_jsxs("div", { className: "grid gap-0.5 rounded-md border border-border-strong bg-white px-3 py-2 text-xs tabular-nums shadow-menu", children: [_jsx("b", { children: capital(name(d)) }), _jsx(Line, { label: t('dashboard.amount'), value: money(d.amount) }), _jsx(Line, { label: t('dashboard.accumulated'), value: money(d.accumulated) })] }));
                                } }), accumulated ? (_jsx(Area, { dataKey: "accumulated", type: "linear", stroke: "var(--chart-1)", strokeWidth: 2, fill: "var(--chart-1)", fillOpacity: 0.12, dot: data.overTime.length === 1, isAnimationActive: false })) : (_jsx(Bar, { dataKey: "amount", fill: "var(--chart-1)", radius: [4, 4, 0, 0], maxBarSize: 24, isAnimationActive: false }))] }) }) }), _jsxs("details", { children: [_jsx("summary", { className: "py-1 text-[13px] font-semibold text-link", children: t('dashboard.numbers') }), _jsxs("table", { className: "w-full text-[13px] tabular-nums", children: [_jsx("thead", { children: _jsxs("tr", { className: "border-b", children: [_jsx("th", { className: "py-1.5 text-left font-semibold", children: t(`dashboard.step.${step}`) }), _jsx("th", { className: "py-1.5 text-right font-semibold", children: t('dashboard.amount') }), _jsx("th", { className: "py-1.5 text-right font-semibold", children: t('dashboard.accumulated') })] }) }), _jsx("tbody", { children: data.overTime.map((d) => (_jsxs("tr", { className: "border-b", children: [_jsx("td", { className: "py-1.5", children: capital(name(d)) }), _jsx("td", { className: "py-1.5 text-right", children: money(d.amount) }), _jsx("td", { className: "py-1.5 text-right", children: money(d.accumulated) })] }, d.from))) })] })] })] }));
}
const Line = ({ label, value }) => (_jsxs("span", { className: "flex justify-between gap-3 text-muted-foreground", children: [label, _jsx("b", { className: "font-semibold text-foreground", children: value })] }));
