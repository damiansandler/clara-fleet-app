import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { StateBadge } from '@/components/state-badge'
import { LinkButton, linkStyle } from '@/components/ui'
import type { Purchase } from '@/data/model'
import { cn } from '@/lib/cn'
import { dayHour, money, number, requestName } from '@/lib/format'
import { useKept } from '@/lib/places'
import { href, withReturn } from '@/lib/router'

const FIRST = 5

/** The purchases of one vehicle or one driver, from the newest to the oldest. */
export function Movements({ purchases }: { purchases: Purchase[] }) {
  const { t } = useTranslation()
  const { model } = useApp()
  const [all, setAll] = useKept('movements', false)
  const list = [...purchases].reverse()
  const shown = all ? list : list.slice(0, FIRST)
  const sub = 'text-[13px] text-subtle-foreground'
  if (!list.length) return <p className="text-subtle-foreground">{t('person.noMovements')}</p>
  return (
    <div className="grid gap-1">
      <ul className="tabular-nums">
        {shown.map((p) => (
          <li key={p.op.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 border-t py-2 first:border-t-0">
            <a href={href(withReturn(`admin/cargas/${encodeURIComponent(p.op.id)}`))} className={cn(linkStyle, 'justify-self-start py-0')}>
              {requestName(p.op.id)}
            </a>
            <b className="text-right font-semibold">{money(p.amount)}</b>
            <span className={sub}>
              {dayHour(p.op.at)} · {model.look.sites.get(p.op.siteId)?.name ?? p.op.siteId}
            </span>
            <span className="justify-self-end"><StateBadge state={p.state} /></span>
          </li>
        ))}
      </ul>
      {list.length > FIRST && !all && (
        <LinkButton className="justify-self-start" onClick={() => setAll(true)}>{t('closing.seeAll', { n: number(list.length) })}</LinkButton>
      )}
    </div>
  )
}
