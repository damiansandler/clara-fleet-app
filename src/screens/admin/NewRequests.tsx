import { useTranslation } from 'react-i18next'
import { findingTitle } from '@/components/finding-text'
import { RequestBadges } from '@/components/state-badge'
import { Card, LinkButton } from '@/components/ui'
import { useApp } from '@/app-state'
import { cn } from '@/lib/cn'
import { dayHour, money, number, requestName } from '@/lib/format'
import { go, href, withReturn } from '@/lib/router'
import { stageOf } from '@/rules/exception'
import type { NewRequest } from '@/rules/new-request'
import { driverName } from './Purchases'

/** On the Dashboard, only the latest */
const SHOWN = 5

/** The requests made in the app, above the purchases of the files. Whoever waits for an answer goes first. */
export function NewRequests({ test = () => true, onDashboard }: { test?: (r: NewRequest) => boolean; onDashboard?: boolean }) {
  const { t } = useTranslation()
  const { model, work, setView } = useApp()
  const list = work.requests.filter(test).reverse()
  list.sort((a, b) => Number(stageOf(b) === 'asked') - Number(stageOf(a) === 'asked'))
  if (!list.length) return null
  const shown = onDashboard ? list.slice(0, SHOWN) : list
  return (
    <Card className="grid gap-1 border-foreground shadow-card">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h2>
          {t('person.newRequests')} {onDashboard && <span className="tabular-nums">{number(list.length)}</span>}
        </h2>
        {list.length > shown.length && (
          <LinkButton
            onClick={() => {
              setView({ state: 'all', reason: '', fleetId: '' })
              go('admin/cargas')
            }}
          >
            {t('dashboard.newAll', { n: number(list.length) })}
          </LinkButton>
        )}
      </div>
      {onDashboard && <p className="text-subtle-foreground">{t('dashboard.newText')}</p>}
      <ul className="tabular-nums">
        {shown.map((r) => {
          const asked = stageOf(r) === 'asked'
          const why = r.decision.findings.filter((f) => f.action === 'reject').map((f) => findingTitle(t, f)).join('. ')
          return (
            <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-t py-2.5 first:border-t-0">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {onDashboard && <span className="font-semibold">{driverName(model.data.assignments, r.driverId)}</span>}
                <b className="font-semibold">{money(r.amount)}</b> <RequestBadges request={r} />
              </span>
              <a
                href={href(onDashboard ? `admin/cargas/${encodeURIComponent(r.id)}?desde=dashboard` : withReturn(`admin/cargas/${encodeURIComponent(r.id)}`))}
                aria-label={`${t(asked ? 'person.answer' : 'person.see')} ${requestName(r.id)}`}
                className={cn(
                  'inline-flex min-h-9 items-center justify-center rounded-md border border-link px-3 text-[13px] font-semibold max-md:min-h-11',
                  asked ? 'bg-primary text-primary-foreground hover:bg-primary-hover' : 'bg-secondary text-secondary-foreground hover:bg-accent',
                )}
              >
                {t(asked ? 'person.answer' : 'person.see')}
              </a>
              <span className="col-span-2 text-[13px] text-subtle-foreground">
                {[requestName(r.id), dayHour(r.at), model.look.sites.get(r.siteId)?.name ?? r.siteId, why].filter(Boolean).join(' · ')}
              </span>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
