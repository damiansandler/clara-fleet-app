import { Ban, Check, X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { Named } from '@/components/Tip'
import { Badge, linkStyle, Plate } from '@/components/ui'
import { cn } from '@/lib/cn'
import { dateRange, list, money, number } from '@/lib/format'
import { href, withReturn } from '@/lib/router'
import { inForceOn } from '@/rules/assignments'
import { isCardBlockedAt } from '@/rules/decide'
import { cardSpending, litersOf } from '@/metrics/cards'
import { costOf, driverCost } from '@/metrics/costs'
import { Kind } from './Kind'
import { Movements } from './Movements'
import { NewRequests } from './NewRequests'

/** One driver, on the right, without leaving the list. */
export function DriverPanel({ id, onClose }: { id: string; onClose: () => void }) {
  const { t } = useTranslation()
  const { model, work } = useApp()
  const { data, look, closing } = model
  const today = closing.slice(0, 10)
  const byCard = useMemo(() => cardSpending(model.purchases), [model])
  const mine = useMemo(() => cardSpending(model.purchases.filter((p) => p.op.request?.driverId === id)), [model, id])
  const cost = useMemo(() => driverCost(model, id), [model, id])
  const rest = costOf(cost.vehicle)
  const others = (cardId: string) => [
    ...new Set(data.assignments.filter((a) => a.cardId === cardId && a.driverId !== id && inForceOn(a, today)).map((a) => a.driverName)),
  ]
  const own = data.assignments.filter((a) => a.driverId === id)
  const current = own.filter((a) => inForceOn(a, today))
  const cards = [...new Set((current.length ? current : own).map((a) => a.cardId))]
  const purchases = model.purchases.filter((p) => p.op.request?.driverId === id)
  const fleetId = look.cards.get(cards[0])?.fleetId
  const h3 = 'text-[15px] font-semibold'
  const box = 'grid gap-0.5 rounded-xl border p-4 tabular-nums'
  const small = 'text-[13px] text-subtle-foreground'
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-sidebar/50" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 right-0 z-40 grid w-[min(460px,100vw)] content-start gap-6 overflow-y-auto bg-popover p-6 shadow-overlay"
        >
          <div className="pr-10">
            <Kind of="drivers" />
            <Dialog.Title>{own[0]?.driverName ?? id}</Dialog.Title>
            <p className="text-subtle-foreground">{data.fleets.find((f) => f.id === fleetId)?.name}</p>
          </div>
          <Dialog.Close
            aria-label={t('app.close')}
            className="absolute top-4 right-4 grid size-11 place-items-center rounded-full hover:bg-accent"
          >
            <X className="size-[18px]" strokeWidth={1.5} aria-hidden />
          </Dialog.Close>
          <NewRequests test={(r) => r.driverId === id} />
          <section className="grid gap-2">
            <h3 className={h3}>{t('person.period')} <span className="font-normal text-subtle-foreground">{dateRange(model.period.from, model.period.to)}</span></h3>
            <div className="grid grid-cols-2 gap-3">
              <div className={box}>
                <span className={small}><Named name={t('nav.purchases')} tip="driverPurchases" /></span>
                <b className="text-xl font-bold">{number(purchases.length)}</b>
              </div>
              <div className={box}>
                <span className={small}><Named name={t('fleet.fuel')} tip="liters" /></span>
                <b className="text-xl font-bold">{t('units.liters', { n: number(litersOf(purchases), 0) })}</b>
              </div>
              <div className={cn(box, 'col-span-2')}>
                <span className={small}><Named name={t('cost.asked')} tip="driverAsked" /></span>
                <b className="text-xl font-bold">{money(cost.fuel)}</b>
                <span className={small}>{t('cost.askedNote')}</span>
              </div>
              {rest.total > 0 && (
                <div className={cn(box, 'col-span-2')}>
                  <span className={small}><Named name={t('cost.ofVehicle')} tip="ofVehicle" /></span>
                  <b className="text-base font-semibold">{money(rest.total)}</b>
                  <span>{[rest.shop && `${t('cost.shop')}: ${money(rest.shop)}`, rest.toll && `${t('cost.toll')}: ${money(rest.toll)}`].filter(Boolean).join(' · ')}</span>
                  <span className={small}>{t('cost.ofVehicleNote')}</span>
                </div>
              )}
            </div>
          </section>
          <section className="grid gap-2">
            <h3 className={h3}>{t('nav.cards')}</h3>
            {cards.map((c) => {
              const card = look.cards.get(c)
              const limit = work.limits[c] ?? card?.limit
              const uses = (current.length ? current : own).filter((a) => a.cardId === c)
              return (
                <div key={c} className={box}>
                  <div className="flex items-center justify-between gap-3">
                    <b className="font-semibold">
                      <a href={href(withReturn(`admin/tarjetas/${encodeURIComponent(c)}`))} className={cn(linkStyle, 'py-0')}>{c}</a>
                      {card?.form && <span className="font-normal text-subtle-foreground"> · {t(`fleet.form.${card.form}`, { defaultValue: card.form })}</span>}
                    </b>
                    {card && !isCardBlockedAt(card, closing) ? (
                      <Badge tone="success" icon={Check}>{t('fleet.cardActive')}</Badge>
                    ) : (
                      <Badge tone="destructive" icon={Ban}>{t('fleet.cardBlocked')}</Badge>
                    )}
                  </div>
                  <span><Named name={t('fleet.limit')} tip="limit" />: {limit == null ? t('limit.none') : money(limit)}</span>
                  <span><Named name={t('person.withCard')} tip="withCard" />: {money(mine.get(c) ?? 0)}</span>
                  {others(c).length > 0 && (
                    <span className={small}>{t('person.shared', { names: list(others(c)), total: money(byCard.get(c) ?? 0) })}</span>
                  )}
                  {uses.map((a) => (
                    <span key={a.id} className="mt-1 flex flex-wrap items-center gap-2">
                      <a href={href(withReturn(`admin/vehiculos/${encodeURIComponent(a.vehicleId)}`))} className={cn(linkStyle, 'py-0')}>
                        <Plate>{look.vehicles.get(a.vehicleId)?.plate ?? a.vehicleId}</Plate>
                      </a>
                      <span className={small}>
                        {look.vehicles.get(a.vehicleId)?.model} · {t('fleet.shift')}: {t(`fleet.${a.shift}`, { defaultValue: a.shift }).toLowerCase()}
                      </span>
                    </span>
                  ))}
                </div>
              )
            })}
          </section>
          <section className="grid gap-1">
            <h3 className={h3}>{t('person.recent')}</h3>
            <Movements purchases={purchases} />
          </section>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
