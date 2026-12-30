import { ArrowDown, ArrowUp, Equal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui'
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
