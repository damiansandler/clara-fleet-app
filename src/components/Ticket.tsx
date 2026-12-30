import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import type { Operation } from '@/data/operations'
import { cn } from '@/lib/cn'
import { NEW } from '@/rules/new-request'
import { hour, longDate, money, number } from '@/lib/format'

/** The receipt, drawn from what was read of it. The files bring no photos, so it says it isn't one. */
export function Ticket({ op, plate }: { op: Operation; /** Plate of the vehicle, to mark a receipt that says another */ plate?: string }) {
  const { t } = useTranslation()
  const { model } = useApp()
  const { receipt } = op
  if (!receipt) return null
  const site = model.look.sites.get(op.siteId)
  const other = !!plate && !!receipt.plate && plate.replace(/\W/g, '') !== receipt.plate.replace(/\W/g, '')
  const line = 'my-3 border-t border-dashed border-border-strong'
  const row = 'flex justify-between gap-3'
  return (
    <figure className="mx-auto w-full max-w-[340px]">
      <div className="rounded-t-lg border border-b-2 border-border-strong border-b-input bg-white px-5 py-4 font-mono text-[13px]/5 [border-bottom-style:dashed]">
        <p className="text-center font-semibold uppercase">{site?.name ?? op.siteId}</p>
        <p className="text-center text-xs text-subtle-foreground">
          {longDate(receipt.at)} · {hour(receipt.at)}
        </p>
        <p className={cn('text-center text-xs text-subtle-foreground', other && 'font-semibold text-warning')}>
          {receipt.plate ? t('ticket.plate', { plate: receipt.plate }) : t('ticket.noPlate')}
          {other && ` · ${t('ticket.otherPlate')}`}
        </p>
        <div className={line} />
        <ul className="grid gap-2">
          {receipt.items.map((i, n) => {
            const shop = !!i.category && i.category !== 'fuel'
            return (
              <li key={n} className={cn(row, shop && '-mx-2 rounded bg-warning-bg px-2 py-1 text-warning')}>
                <span>
                  {i.name}
                  <span className={cn('block text-xs', !shop && 'text-subtle-foreground')}>
                    {shop ? t('ticket.notFuel') : i.liters != null && t('units.liters', { n: number(i.liters) })}
                  </span>
                </span>
                <span className="whitespace-nowrap">{money(i.amount)}</span>
              </li>
            )
          })}
        </ul>
        <div className={line} />
        <p className={cn(row, 'font-semibold')}>
          <span>TOTAL</span>
          <span>{money(receipt.amount)}</span>
        </p>
        {receipt.fiscalKey && (
          <p className="mt-3 text-[11px]/4 break-all text-subtle-foreground">{t('ticket.invoice', { key: receipt.fiscalKey })}</p>
        )}
      </div>
      <figcaption className="mt-2 px-1 text-xs text-subtle-foreground">{t(op.id.startsWith(NEW) ? 'ticket.noteDemo' : 'ticket.note')}</figcaption>
    </figure>
  )
}
