import { Check, Gauge, type LucideIcon, MapPin, Route, TriangleAlert } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { Named, type Tip } from '@/components/Tip'
import { Badge, Card, InfoTip, linkStyle } from '@/components/ui'
import type { Purchase } from '@/data/model'
import { cn } from '@/lib/cn'
import { dayHour, number, requestName } from '@/lib/format'
import { href, withReturn } from '@/lib/router'
import { trackOf } from '@/metrics/vehicle-track'
import { Metric } from './Fact'

/** Kilometers. Further than this, the closest station isn't near. */
const NEAR = 50

/** The odometer and the location of one vehicle, and which of its fill-ups to look at. */
export function VehicleTrack({ id, purchases }: { id: string; purchases: Purchase[] }) {
  const { t } = useTranslation()
  const { model, work } = useApp()
  const { odometer, driven, place, alerts } = useMemo(() => trackOf(model, id, purchases, work.requests), [model, id, purchases, work.requests])
  const km = (n: number, decimals = 0) => t('evidence.km', { n: number(n, decimals, decimals) })
  const name = (Icon: LucideIcon, text: string, tip: Tip) => (
    <span className="flex items-center gap-1.5"><Icon className="size-4" strokeWidth={1.75} aria-hidden /><Named name={text} tip={tip} /></span>
  )
  return (
    <Card className="grid gap-4 shadow-card">
      <h2 className="flex items-center gap-0.5">
        {t('track.title')}
        <InfoTip what={t('track.title')}>{t('track.about')}</InfoTip>
      </h2>
      <div className="grid rounded-xl border max-md:divide-y md:grid-cols-3 md:divide-x">
        <Metric
          name={name(Gauge, t('track.odometer'), 'odometer')}
          main={odometer ? km(odometer.value) : t('track.unknown')}
          note={odometer ? t('track.odometerNote', { date: dayHour(odometer.at), id: requestName(odometer.id) }) : t('track.noOdometer')}
        />
        <Metric
          name={name(Route, t('track.driven'), 'driven')}
          main={driven?.km != null ? km(driven.km) : t('track.unknown')}
          note={!driven ? t('track.noDriven') : driven.km == null ? t('track.back') : t(driven.opening ? 'track.drivenNote' : 'track.drivenFirst', { n: number(driven.from, 0) })}
        />
        <Metric
          name={name(MapPin, t('track.place'), 'place')}
          main={!place ? t('track.unknown') : place.near ? t(place.near.km <= NEAR ? 'track.near' : 'track.away', { city: place.near.city || place.near.name, km: number(place.near.km, 0) }) : dayHour(place.at)}
          note={
            !place ? t('track.noPlace')
              : place.near ? t('track.placeNote', { km: number(place.near.km, 1, 1), site: place.near.name, date: dayHour(place.at) })
                : t('track.placeAlone', { date: dayHour(place.at) })
          }
        />
      </div>
      {alerts.length === 0 ? (
        <p className="flex items-center gap-1.5 text-subtle-foreground"><Check className="size-4 shrink-0 text-success" aria-hidden />{t('track.none')}</p>
      ) : (
        <div className="grid gap-1">
          <h3 className="text-[15px] font-semibold">{t('track.alerts', { count: alerts.length, n: number(alerts.length) })}</h3>
          <ul className="tabular-nums">
            {[...alerts].reverse().map(({ purchase: { op }, what }) => (
              <li key={op.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t py-2 first:border-t-0">
                <a href={href(withReturn(`admin/cargas/${encodeURIComponent(op.id)}`))} className={cn(linkStyle, 'py-0')}>{requestName(op.id)}</a>
                <span className="text-[13px] text-subtle-foreground">{dayHour(op.at)}</span>
                {what.map((x) => <Badge key={x} tone="warning" icon={TriangleAlert}>{t(`track.${x}`)}</Badge>)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  )
}
