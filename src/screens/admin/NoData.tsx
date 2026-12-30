import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { Button, Card } from '@/components/ui'
import { dateRange } from '@/lib/format'
import { go } from '@/lib/router'

/** Nothing in the dates chosen: it says which dates have data and takes you there. */
export function NoData({ title }: { title?: string }) {
  const { t } = useTranslation()
  const { model, view, setView, work } = useApp()
  const { period: all } = model
  // Files without any purchase: the dates have nothing to do with it.
  if (!model.purchases.length) {
    const some = work.requests.length > 0
    return (
      <Card className="grid justify-items-start gap-3">
        <div>
          <b className="font-semibold">{t(some ? 'period.onlyRequests' : 'period.noPurchases')}</b>
          <p className="text-subtle-foreground">{t(some ? 'period.onlyRequestsText' : 'period.noPurchasesText')}</p>
        </div>
        {!some && <Button variant="secondary" onClick={() => go('conductor')}>{t('entry.enterDriver')}</Button>}
      </Card>
    )
  }
  const { from, to } = view.period
  const away = to < all.from || from > all.to
  const complete = from <= all.from && to >= all.to
  return (
    <Card className="grid justify-items-start gap-3">
      <div>
        <b className="font-semibold">{away || !title ? t(away ? 'period.noData' : 'dashboard.empty') : title}</b>
        <p className="text-subtle-foreground">{t('period.available', { range: dateRange(all.from, all.to) })}</p>
      </div>
      {!complete && (
        <Button variant="secondary" onClick={() => setView({ period: all })}>{t('period.seeAllData')}</Button>
      )}
    </Card>
  )
}
