import { Ban, Check, Clock, Minus } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import type { Site } from '@/data/types'
import { day, list, money, number, word } from '@/lib/format'
import { matches } from '@/lib/search'
import { blockedSites } from '@/rules/new-request'
import { priceOn } from '@/rules/prices'
import { Badge, Field } from './ui'

const SHOWN = 6

/** One station already chosen. The others of its area, and a search for the rest, only when asked for. */
export function StationPicker(props: {
  site: Site
  stations: { near: Site[]; rest: Site[] }
  cardId: string
  fuel: string
  onChange: (siteId: string) => void
}) {
  const { t } = useTranslation()
  const { model } = useApp()
  const { site, fuel } = props
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const toggle = useRef<HTMLButtonElement>(null)
  const blocked = useMemo(() => blockedSites(model, props.cardId), [model, props.cardId])

  const others = props.stations.near.filter((s) => s.id !== site.id)
  const rest = props.stations.rest.filter((s) => s.id !== site.id)
  const found = text.trim() ? [...others, ...rest].filter((s) => matches(text, s.name, s.city)) : others
  const cities = [...new Set(others.map((s) => s.city).filter(Boolean))]

  const about = (s: Site) => {
    const p = priceOn(s, fuel, model.closing.slice(0, 10))
    const now = p?.agreed ?? p?.list
    return (
      <>
        <b className="block font-semibold">{s.name}</b>
        <span className="block text-[13px] text-subtle-foreground tabular-nums">
          {now == null ? t('driver.noPrice') : `${t('units.perLiter', { price: money(now) })} · ${word('fuel', fuel)}`}
        </span>
        <span className="mt-1.5 block">
          {blocked.has(s.id) ? (
            <Badge tone="destructive" icon={Ban}>{t('driver.blocked')}</Badge>
          ) : p?.agreed != null ? (
            <Badge tone="success" icon={Check}>
              {p.agreedUntil ? t('driver.agreed', { date: day(p.agreedUntil) }) : t('driver.agreedOpen')}
            </Badge>
          ) : p?.expiredOn ? (
            <Badge tone="neutral" icon={Clock}>{t('driver.expired', { date: day(p.expiredOn) })}</Badge>
          ) : (
            <Badge tone="neutral" icon={Minus}>{t('driver.notAgreed')}</Badge>
          )}
        </span>
      </>
    )
  }

  const pick = (id: string) => {
    props.onChange(id)
    setOpen(false)
    setText('')
    toggle.current?.focus()
  }

  return (
    <section className="grid gap-2" aria-label={t('driver.station')}>
      <h2 className="text-[13px] font-semibold">{t('driver.station')}</h2>
      <div className="rounded-lg border border-border-strong p-3">{about(site)}</div>
      {others.length + rest.length > 0 && (
        <button
          ref={toggle}
          type="button"
          aria-expanded={open}
          className="min-h-11 justify-self-start text-left font-semibold text-link underline underline-offset-3"
          onClick={() => setOpen(!open)}
        >
          {t(open ? 'driver.keepStation' : 'driver.changeStation')}
        </button>
      )}
      {open && (
        <div className="grid gap-3 rounded-lg bg-muted p-3">
          {rest.length > 0 && (
            <Field
              id="station-search"
              phone
              type="search"
              autoComplete="off"
              label={t('driver.searchStation')}
              help={t('driver.searchStationHelp')}
              value={text}
              onChange={(e) => setText(e.target.value)}
              // Enter looks for it. It doesn't send the request.
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            />
          )}
          {!text.trim() && others.length > 0 && (
            <h3 className="text-[13px] font-semibold">
              {cities.length ? t('driver.othersIn', { cities: list(cities) }) : t('driver.others')}
            </h3>
          )}
          <ul className="grid gap-2">
            {(text.trim() ? found.slice(0, SHOWN) : found).map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  className="w-full rounded-lg border border-border-strong bg-card p-3 text-left hover:border-foreground"
                  onClick={() => pick(s.id)}
                >
                  {about(s)}
                </button>
              </li>
            ))}
          </ul>
          <p role="status" className="text-[13px] text-subtle-foreground empty:hidden">
            {text.trim() && !found.length
              ? t('driver.stationNotFound')
              : text.trim() && found.length > SHOWN
                ? t('resolve.vehicle.more', { count: found.length - SHOWN, n: number(found.length - SHOWN) })
                : ''}
          </p>
        </div>
      )}
    </section>
  )
}
