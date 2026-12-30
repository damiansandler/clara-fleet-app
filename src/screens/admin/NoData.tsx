import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { Button, Card } from '@/components/ui'
import { dateRange } from '@/lib/format'

/** Nothing in the dates chosen: it says which dates have data and takes you there. */
export function NoData({ title }: { title?: string }) {
  const { t } = useTranslation()
  const { model, view, setView } = useApp()
  const { period: all } = model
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
