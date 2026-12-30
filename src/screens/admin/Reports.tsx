import { ArrowLeft, ArrowRight, Check, Download } from 'lucide-react'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import {
  cellsOf, type Column, COLUMNS, NUMBERS, type Transaction, transactions, transactionsCsv, type Words,
} from '@/closing/transactions'
import { Alert, Button, Card, linkStyle, Select } from '@/components/ui'
import { round2 } from '@/data/operations'
import { cn } from '@/lib/cn'
import { capital, day, money, number, requestName, word } from '@/lib/format'
import { href, useRoute, withReturn } from '@/lib/router'
import { saveFile } from '@/lib/save-file'
import { COST_COLUMNS, COST_NUMBERS, type CostColumn, type CostRow, costRows, costsCsv } from '@/metrics/costs'
import { Layout } from './Layout'
import { NoData } from './NoData'
import { PeriodPicker } from './PeriodPicker'

const SHOWN = 10

const FILES = ['transactions', 'costs'] as const

/** What can be exported: every purchase, or what each vehicle cost. */
export function Reports() {
  const { t } = useTranslation()
  const chosen = useRoute().query.get('ver') === 'costos' ? 'costs' : 'transactions'
  return (
    <Layout section="reports">
      <div>
        <h1 tabIndex={-1}>{t('nav.reports')}</h1>
        <p className="text-subtle-foreground">{t('reports.intro')}</p>
      </div>
      <nav aria-label={t('cost.what')} className="flex gap-6 border-b">
        {FILES.map((x) => (
          <a
            key={x}
            href={href(`admin/reportes${x === 'costs' ? '?ver=costos' : ''}`)}
            aria-current={x === chosen ? 'page' : undefined}
            className="-mb-px border-b-2 border-transparent py-2.5 font-medium text-muted-foreground aria-[current]:border-link aria-[current]:font-semibold aria-[current]:text-link"
          >
            {t(x === 'costs' ? 'cost.byVehicle' : 'cost.transactions')}
          </a>
        ))}
      </nav>
      {chosen === 'costs' ? <Costs /> : <Transactions />}
    </Layout>
  )
}

/** The fleets that bought something */
function useFleets() {
  const { model, work } = useApp()
  const active = new Set([...model.purchases.map((p) => p.op.fleetId), ...work.requests.map((r) => model.look.cards.get(r.cardId)?.fleetId)])
  return model.data.fleets.filter((f) => active.has(f.id))
}

function Filters() {
  const { t } = useTranslation()
  const { view, setView } = useApp()
  return (
    <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
      <PeriodPicker />
      <Select
        id="report-fleet"
        label={t('period.fleet')}
        className="max-md:w-full"
        value={view.fleetId}
        onChange={(e) => setView({ fleetId: e.target.value })}
      >
        <option value="">{t('period.allFleets')}</option>
        {useFleets().map((f) => (
          <option key={f.id} value={f.id}>{f.name}</option>
        ))}
      </Select>
    </div>
  )
}

function Saved({ saved }: { saved: { ok: boolean; file: string } | null }) {
  const { t } = useTranslation()
  return (
    <div role="status" className="empty:hidden">
      {saved?.ok && (
        <p className="flex items-center gap-1.5 text-success">
          <Check className="size-4" aria-hidden />
          {t('reports.saved', { file: saved.file })}
        </p>
      )}
      {saved && !saved.ok && <Alert tone="warning" title={t('reports.notSaved')} />}
    </div>
  )
}

/** One row per vehicle. What has no vehicle yet goes last, so the total is the same as in the app. */
function Costs() {
  const { t } = useTranslation()
  const { model, view: { fleetId, period } } = useApp()
  const [saved, setSaved] = useState<{ ok: boolean; file: string } | null>(null)
  const rows = useMemo(() => costRows(model, period, fleetId), [model, period, fleetId])
  const vehicles = rows.filter((r) => r.vehicleId)
  const none = rows.find((r) => !r.vehicleId)
  const file = `${t('cost.file')}_${period.from}_${period.to}.csv`
  const words = { column: (c: CostColumn) => t(`cost.columns.${c}`), none: t('cost.noVehicle') }
  const download = async () => setSaved({ ok: await saveFile(file, costsCsv(rows, words)), file })
  const cell = (r: CostRow, c: CostColumn) => {
    if (c === 'plate') {
      return r.vehicleId ? <a className={linkStyle} href={href(withReturn(`admin/vehiculos/${encodeURIComponent(r.vehicleId)}`))}>{r.plate}</a> : t('cost.noVehicle')
    }
    const value = r[c]
    if (value == null || value === '') return <span className="text-subtle-foreground">—</span>
    return typeof value === 'string' ? value : c === 'tank' ? number(value) : money(value)
  }
  return (
    <>
      <Card className="grid gap-5 shadow-card">
        <div>
          <h2>{t('cost.byVehicle')}</h2>
          <p className="text-subtle-foreground">{t('cost.reportText')}</p>
        </div>
        <Filters />
        {rows.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t pt-4">
            <p className="tabular-nums">
              <b className="text-base font-semibold">{t('cost.rows', { count: vehicles.length, n: number(vehicles.length) })}</b>
              {' · '}
              {t('cost.total')}: {money(round2(rows.reduce((s, r) => s + r.total, 0)))}
            </p>
            <Button onClick={download} className="max-md:w-full">
              <Download className="size-[18px]" strokeWidth={1.5} aria-hidden />
              {t('reports.export')}
            </Button>
          </div>
        )}
        <Saved saved={saved} />
      </Card>
      {rows.length === 0 ? (
        <NoData />
      ) : (
        <section className="grid min-w-0 gap-3">
          <div>
            <h2>{t('reports.preview')}</h2>
            {none && <p>{t('cost.rowText')}</p>}
            <p className="text-subtle-foreground">
              {t(vehicles.length > SHOWN ? 'cost.preview' : 'cost.previewAll', { n: Math.min(SHOWN, vehicles.length), total: number(vehicles.length), columns: COST_COLUMNS.length })}
            </p>
          </div>
          <Sideways label={t('reports.preview')}>
            <table className="w-max min-w-full border-collapse">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  {COST_COLUMNS.map((c) => (
                    <th key={c} className={cn('p-3 font-semibold whitespace-nowrap', COST_NUMBERS.includes(c) && 'text-right')}>{words.column(c)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...vehicles.slice(0, SHOWN), ...(none ? [none] : [])].map((r) => (
                  <tr key={r.vehicleId ?? ''} className="border-b last:border-b-0">
                    {COST_COLUMNS.map((c) => (
                      <td key={c} className={cn('px-3 py-2.5 whitespace-nowrap tabular-nums', COST_NUMBERS.includes(c) && 'text-right', c === 'total' && 'font-semibold')}>
                        {cell(r, c)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Sideways>
        </section>
      )}
    </>
  )
}

/** One row per purchase, also the ones that were rejected and never paid. */
function Transactions() {
  const { t } = useTranslation()
  const { model, work, view } = useApp()
  const { fleetId, period } = view
  const [saved, setSaved] = useState<{ ok: boolean; file: string } | null>(null)
  const list = useMemo(() => transactions(model, work.requests, period, fleetId), [model, work.requests, period, fleetId])
  const words: Words = {
    column: (c) => t(`reports.columns.${c}`),
    id: requestName,
    fuel: (code) => capital(word('fuel', code)),
    decision: (d) => t(`state.${d}`),
    papers: (p) =>
      Array.isArray(p)
        ? p.map((r) => t(`reason.${r}`)).join('. ')
        : t({ match: 'reports.match', solved: 'reports.solved', none: 'reports.noPapers' }[p]),
  }

  const charged = round2(list.reduce((s, x) => s + (x.charged ?? 0), 0))
  const rejected = list.filter((x) => !x.paid).length
  const file = `${t('reports.file')}_${period.from}_${period.to}.csv`
  const download = async () => setSaved({ ok: await saveFile(file, transactionsCsv(list, words)), file })
  const shown = (x: Transaction, c: Column, value: string | number | null) => {
    if (value == null || value === '') return <span className="text-subtle-foreground">—</span>
    if (c === 'day') return day(x.at)
    if (c === 'amount' || c === 'charged') return money(Number(value))
    if (typeof value === 'number') return number(value)
    if (c !== 'id') return value
    return <a className={linkStyle} href={href(`admin/cargas/${encodeURIComponent(x.id)}`)}>{value}</a>
  }

  return (
    <>
      <Card className="grid gap-5 shadow-card">
        <div>
          <h2>{t('reports.title')}</h2>
          <p className="text-subtle-foreground">{t('reports.text')}</p>
        </div>
        <Filters />
        {list.length > 0 && <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t pt-4">
          <p className="tabular-nums">
            <b className="text-base font-semibold">{t('reports.count', { count: list.length, n: number(list.length) })}</b>
            {' · '}
            {t('reports.charged', { amount: money(charged) })}
            {rejected > 0 && ` · ${t('reports.rejected', { count: rejected, n: number(rejected) })}`}
          </p>
          <Button onClick={download} className="max-md:w-full">
            <Download className="size-[18px]" strokeWidth={1.5} aria-hidden />
            {t('reports.export')}
          </Button>
        </div>}
        <Saved saved={saved} />
      </Card>
      {list.length === 0 ? (
        <NoData />
      ) : (
        <section className="grid min-w-0 gap-3">
          <div>
            <h2>{t('reports.preview')}</h2>
            <p>{t('reports.rowText')}</p>
            <p className="text-subtle-foreground">
              {t(list.length > SHOWN ? 'reports.previewText' : 'reports.previewAll', { n: Math.min(SHOWN, list.length), total: number(list.length), columns: COLUMNS.length })}
            </p>
          </div>
          <Sideways label={t('reports.preview')}>
            <table className="w-max border-collapse">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  {COLUMNS.map((c) => (
                    <th key={c} className={cn('p-3 font-semibold whitespace-nowrap', NUMBERS.includes(c) && 'text-right')}>
                      {words.column(c)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.slice(0, SHOWN).map((x) => {
                  const cells = cellsOf(x, words)
                  return (
                    <tr key={x.id} className="border-b last:border-b-0">
                      {COLUMNS.map((c) => (
                        <td
                          key={c}
                          className={cn(
                            'px-3 py-2.5 whitespace-nowrap tabular-nums',
                            NUMBERS.includes(c) && 'text-right',
                            c === 'decision' && !x.paid && 'font-semibold text-destructive',
                          )}
                        >
                          {shown(x, c, cells[c])}
                        </td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Sideways>
        </section>
      )}
    </>
  )
}

/** A table wider than the screen: its edge fades where it goes on, and a button moves it. */
function Sideways({ label, children }: { label: string; children: ReactNode }) {
  const { t } = useTranslation()
  const box = useRef<HTMLDivElement>(null)
  const [side, setSide] = useState<'fits' | 'more' | 'end'>('fits')
  useEffect(() => {
    const el = box.current!
    const look = () => {
      const left = el.scrollWidth - el.clientWidth
      setSide(left < 2 ? 'fits' : el.scrollLeft < left - 2 ? 'more' : 'end')
    }
    look()
    const size = new ResizeObserver(look)
    size.observe(el)
    size.observe(el.firstElementChild!)
    el.addEventListener('scroll', look, { passive: true })
    return () => {
      size.disconnect()
      el.removeEventListener('scroll', look)
    }
  }, [])
  const Arrow = side === 'end' ? ArrowLeft : ArrowRight
  const move = () => box.current!.scrollTo({ left: side === 'end' ? 0 : box.current!.scrollLeft + box.current!.clientWidth * 0.8, behavior: 'smooth' })
  return (
    <div className="grid min-w-0 gap-2">
      {side !== 'fits' && (
        <Button variant="secondary" size="small" className="justify-self-end" onClick={move}>
          {side === 'end' && <Arrow className="size-4" aria-hidden />}
          {t(side === 'end' ? 'reports.firstColumns' : 'reports.moreColumns')}
          {side === 'more' && <Arrow className="size-4" aria-hidden />}
        </Button>
      )}
      <div className="relative min-w-0">
        <div ref={box} tabIndex={0} role="region" aria-label={label} className="overflow-x-auto rounded-xl border bg-card">
          {children}
        </div>
        {side === 'more' && (
          <div aria-hidden className="pointer-events-none absolute inset-y-px right-px w-14 rounded-r-xl bg-linear-to-r from-transparent to-foreground/15" />
        )}
      </div>
    </div>
  )
}
