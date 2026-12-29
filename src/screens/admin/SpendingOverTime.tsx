import { Check } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Area, Bar, CartesianGrid, ComposedChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card } from '@/components/ui'
import { cn } from '@/lib/cn'
import { dateRange, day, money, number } from '@/lib/format'
import type { Period, Spending } from '@/metrics/spending'

const axis = { fontSize: 12, fill: 'var(--muted-foreground)' }

export function SpendingOverTime({ data, period }: { data: Spending; period: Period }) {
  const { t } = useTranslation()
  const [mode, setMode] = useState<'daily' | 'accumulated'>('daily')
  const range = dateRange(period.from, period.to)
  const top = data.byDay.reduce((a, b) => (b.amount > a.amount ? b : a))
  const accumulated = mode === 'accumulated'
  const short = (n: number) => (n >= 1000 ? t('units.thousand', { n: number(n / 1000, 1) }) : number(n, 0))

  return (
    <Card className="grid content-start gap-3">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h3 className="text-base font-semibold">{t('dashboard.overTime')}</h3>
        <div role="group" aria-label={t('dashboard.how')} className="flex rounded-md border border-border-strong bg-accent p-0.5">
          {(['daily', 'accumulated'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={cn(
                'flex min-h-8 items-center gap-1 rounded-[10px] px-3 text-[13px] font-medium max-md:min-h-10',
                mode === m && 'bg-white font-semibold shadow-[0_1px_3px_rgb(3_34_87/0.16)]',
              )}
            >
              {mode === m && <Check className="size-3.5" aria-hidden />}
              {t(`dashboard.${m}`)}
            </button>
          ))}
        </div>
      </div>
      <p className="text-subtle-foreground tabular-nums">
        {accumulated
          ? t('dashboard.totalIn', { amount: money(data.total), range })
          : t('dashboard.top', { day: day(top.day), amount: money(top.amount) })}
      </p>
      <div role="img" aria-label={t('dashboard.chartLabel', { range })} className="h-60 [&_*:focus]:outline-none">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data.byDay} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="day" tickFormatter={day} tick={axis} tickLine={false} axisLine={{ stroke: 'var(--border-strong)' }} interval="equidistantPreserveStart" minTickGap={8} />
            <YAxis tickFormatter={short} tick={axis} tickLine={false} axisLine={false} width={58} />
            <Tooltip
              cursor={accumulated ? { stroke: 'var(--foreground)' } : { fill: 'var(--accent)' }}
              content={({ active, payload }) => {
                const d = active && (payload?.[0]?.payload as Spending['byDay'][number] | undefined)
                if (!d) return null
                return (
                  <div className="grid gap-0.5 rounded-md border border-border-strong bg-white px-3 py-2 text-xs tabular-nums shadow-card">
                    <b>{day(d.day)}</b>
                    <Line label={t('dashboard.amount')} value={money(d.amount)} />
                    <Line label={t('dashboard.accumulated')} value={money(d.accumulated)} />
                  </div>
                )
              }}
            />
            {accumulated ? (
              <Area
                dataKey="accumulated"
                type="linear"
                stroke="var(--chart-1)"
                strokeWidth={2}
                fill="var(--chart-1)"
                fillOpacity={0.12}
                dot={data.byDay.length === 1}
                isAnimationActive={false}
              />
            ) : (
              <Bar dataKey="amount" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <details>
        <summary className="py-1 text-[13px] font-semibold text-link">{t('dashboard.numbers')}</summary>
        <table className="w-full text-[13px] tabular-nums">
          <thead>
            <tr className="border-b">
              <th className="py-1.5 text-left font-semibold">{t('dashboard.day')}</th>
              <th className="py-1.5 text-right font-semibold">{t('dashboard.amount')}</th>
              <th className="py-1.5 text-right font-semibold">{t('dashboard.accumulated')}</th>
            </tr>
          </thead>
          <tbody>
            {data.byDay.map((d) => (
              <tr key={d.day} className="border-b">
                <td className="py-1.5">{day(d.day)}</td>
                <td className="py-1.5 text-right">{money(d.amount)}</td>
                <td className="py-1.5 text-right">{money(d.accumulated)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </Card>
  )
}

const Line = ({ label, value }: { label: string; value: string }) => (
  <span className="flex justify-between gap-3 text-muted-foreground">
    {label}
    <b className="font-semibold text-foreground">{value}</b>
  </span>
)
