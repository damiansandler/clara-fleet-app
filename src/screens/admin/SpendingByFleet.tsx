import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { Named } from '@/components/Tip'
import { Card, LinkButton } from '@/components/ui'
import { vehiclesOf } from '@/data/model'
import { cn } from '@/lib/cn'
import { money, number, percent } from '@/lib/format'
import { type Spending, spending } from '@/metrics/spending'

const TOP = 5

/** Fleets from highest to lowest. Opening one, or choosing it in the filter, shows its vehicles. */
export function SpendingByFleet({ all }: { all: Spending }) {
  const { t } = useTranslation()
  const { model, view } = useApp()
  const [opened, setOpened] = useState('')
  const fleetId = view.summaryFleet || (all.byFleet.some((f) => f.id === opened) ? opened : '')
  const data = useMemo(() => {
    if (!fleetId || view.summaryFleet) return all
    return spending(model.data, model.purchases.map((p) => p.op), vehiclesOf(model.purchases), view.period, fleetId)
  }, [all, fleetId, model, view])

  const fleetName = (id: string) => model.data.fleets.find((f) => f.id === id)?.name ?? id
  const rows = fleetId
    ? data.byVehicle.map((v) => {
        const vehicle = model.look.vehicles.get(v.id)
        return { ...v, name: vehicle?.plate ?? v.id, note: vehicle?.model ?? '' }
      })
    : data.byFleet.map((f) => ({
        ...f,
        name: fleetName(f.id),
        note: t('dashboard.charged', { count: f.purchases, n: number(f.purchases) }),
      }))
  const shown = rows.slice(0, TOP)
  const others = rows.length - shown.length
  const max = Math.max(shown[0]?.amount ?? 0, fleetId ? data.noVehicle : 0) || 1

  const row = (r: (typeof rows)[number], i: number) => {
    const body = (
      <>
        <span className="font-medium text-muted-foreground">{i + 1}</span>
        <span className="grid min-w-0">
          <b className={cn('font-semibold', !fleetId && 'text-link underline underline-offset-3')}>{r.name}</b>
          <small className="text-xs text-muted-foreground">{r.note}</small>
        </span>
        <span className="grid text-right">
          <b className="font-semibold">{money(r.amount)}</b>
          <small className="text-xs text-muted-foreground">{t('dashboard.ofTotal', { pct: percent(r.share) })}</small>
        </span>
        <Meter share={r.amount / max} />
      </>
    )
    const grid = 'grid w-full grid-cols-[20px_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 rounded-md px-2 py-1.5 text-left'
    return (
      <li key={r.id}>
        {fleetId ? (
          <div className={grid}>{body}</div>
        ) : (
          <button type="button" className={cn(grid, 'hover:bg-accent')} onClick={() => setOpened(r.id)}>
            {body}
          </button>
        )}
      </li>
    )
  }

  return (
    <Card className="grid content-start gap-3">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4">
        <h3 className="text-base font-semibold">
          {fleetId ? <Named name={t('dashboard.byVehicle', { fleet: fleetName(fleetId) })} tip="byVehicle" /> : <Named name={t('dashboard.byFleet')} tip="byFleet" />}
        </h3>
        {fleetId && !view.summaryFleet && (
          <LinkButton onClick={() => setOpened('')}>{t('dashboard.backFleets')}</LinkButton>
        )}
      </div>
      <p className="text-subtle-foreground">{t(fleetId ? 'dashboard.byVehicleText' : 'dashboard.byFleetText')}</p>
      <ol className="-mx-2 grid gap-1 tabular-nums">{shown.map(row)}</ol>
      {fleetId && data.noVehicle > 0 && (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-1 border-t pt-3 tabular-nums">
          <span className="grid">
            <b className="font-semibold">{t('dashboard.noVehicle')}</b>
            <small className="text-xs text-muted-foreground">{t('dashboard.noVehicleText')}</small>
          </span>
          <span className="grid text-right">
            <b className="font-semibold">{money(data.noVehicle)}</b>
            <small className="text-xs text-muted-foreground">
              {t('dashboard.ofTotal', { pct: percent(data.noVehicle / data.total) })}
            </small>
          </span>
        </div>
      )}
      {others > 0 && (
        <p className="text-[13px] text-subtle-foreground">
          {t(fleetId ? 'dashboard.others' : 'dashboard.otherFleets', { count: others, n: number(others) })}
        </p>
      )}
    </Card>
  )
}

const Meter = ({ share }: { share: number }) => (
  <span className="col-span-2 col-start-2 h-2 overflow-hidden rounded bg-muted">
    <span className="block h-full rounded-r bg-chart-1" style={{ width: `${share * 100}%` }} />
  </span>
)
