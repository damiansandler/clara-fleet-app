import { ArrowDown, ArrowUp, Equal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui'
import { cn } from '@/lib/cn'
import { longDate, money } from '@/lib/format'
import type { ComparedPrice } from '@/rules/stations'

const sub = 'text-[13px] text-subtle-foreground'

/** What a liter costs today, and where that price comes from. */
export function Pays({ price }: { price: ComparedPrice }) {
  const { t } = useTranslation()
  if (price.pays == null) return <span className="text-subtle-foreground">{t('prices.unknown')}</span>
  return (
    <>
      <b className="text-base font-semibold whitespace-nowrap">{money(price.pays)}</b>
      <div className={price.state === 'expired' ? 'text-[13px] text-warning' : sub}>
        {price.state === 'agreed'
          ? price.until ? t('prices.agreedUntil', { date: longDate(price.until) }) : t('prices.agreed')
          : price.state === 'expired' ? t('prices.expired', { date: longDate(price.until!) }) : t('prices.none')}
      </div>
    </>
  )
}

export function Saving({ price }: { price: ComparedPrice }) {
  const { t } = useTranslation()
  if (price.saving == null) return <span className="text-subtle-foreground">{t('prices.noSaving')}</span>
  return <span className="font-semibold whitespace-nowrap text-success">{t('prices.saving', { amount: money(price.saving) })}</span>
}

/** The price of a fuel when all of them are in sight: the number, where it comes from and if it's the best or the worst of its city. */
export function ShortPrice({ price, place, city }: { price: ComparedPrice; /** Without it, it isn't compared */ place?: ComparedPrice['place']; city: string }) {
  const { t } = useTranslation()
  if (price.pays == null) return <span className="text-subtle-foreground">{t('prices.unknown')}</span>
  const mark = place === 'cheapest' ? { Icon: ArrowDown, tone: 'bg-success-bg text-success' } : place === 'dearest' ? { Icon: ArrowUp, tone: 'bg-warning-bg text-warning' } : null
  const says = place === 'cheapest' || place === 'dearest' ? t(`prices.${place}`, { city }) : ''
  return (
    <>
      <span className="inline-flex items-center gap-1.5">
        <b className="text-base font-semibold whitespace-nowrap">{money(price.pays)}</b>
        {mark && (
          <span title={says} className={cn('grid size-5 place-items-center rounded-full', mark.tone)}>
            <mark.Icon className="size-3.5" aria-hidden />
            <span className="sr-only">{says}</span>
          </span>
        )}
      </span>
      <div className={price.state === 'expired' ? 'text-[13px] text-warning' : sub}>{t(`prices.short.${price.state}`)}</div>
    </>
  )
}

/** Next to the other stations of the city. */
export function Place({ price, city }: { price: ComparedPrice; city: string }) {
  const { t } = useTranslation()
  if (!price.place) return <span className="text-subtle-foreground">{t('prices.unknown')}</span>
  if (price.place === 'only') return <span className="text-subtle-foreground">{t('prices.only', { city })}</span>
  if (price.place === 'same') return <Badge tone="neutral" icon={Equal}>{t('prices.same', { city })}</Badge>
  if (price.place === 'cheapest') return <Badge tone="success" icon={ArrowDown}>{t('prices.cheapest', { city })}</Badge>
  const more = t('prices.more', { amount: money(price.extra) })
  if (price.place === 'middle') return <span>{more}</span>
  return (
    <>
      <Badge tone="warning" icon={ArrowUp}>{t('prices.dearest', { city })}</Badge>
      <div className={sub}>{more}</div>
    </>
  )
}
