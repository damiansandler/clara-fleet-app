import { useTranslation } from 'react-i18next'
import { Named, type Tip } from '@/components/Tip'
import { cn } from '@/lib/cn'
import { dayHour, number } from '@/lib/format'
import type { Tank, Unmeasured } from '@/metrics/tanks'

/** The count of one tank, from what it had to what was measured. */
export function TankCount({ tank, unnamed }: { tank: Tank | Unmeasured; /** Its name is already on the screen */ unnamed?: boolean }) {
  const { t } = useTranslation()
  const row = (name: string, value: number, tip?: Tip) => (
    <div className={cn('flex justify-between gap-4 border-t py-2', tip && 'font-semibold')}>
      <dt>{tip ? <Named name={name} tip={tip} /> : name}</dt>
      <dd>{t('units.liters', { n: number(value) })}</dd>
    </div>
  )
  return (
    <section className="grid gap-2">
      {!unnamed && <h3 className="font-semibold">{tank.name}</h3>}
      <dl className="tabular-nums">
        {row(t('dashboard.tankHad'), tank.had)}
        {row(t('dashboard.tankIn'), tank.in)}
        {row(t('dashboard.tankOut'), tank.out)}
        {row(t('dashboard.tankExpected'), tank.expected, 'tankExpected')}
        {tank.measured != null && (
          <>
            {row(t('dashboard.tankMeasured', { date: dayHour(tank.readingAt) }), tank.measured, 'tankMeasured')}
            {row(t(tank.missing >= 0 ? 'dashboard.tankMissing' : 'dashboard.tankExtra'), Math.abs(tank.missing), 'tankGap')}
          </>
        )}
      </dl>
      {tank.tolerance != null && (
        <p className="text-subtle-foreground">{t('dashboard.tankTolerance', { n: number(tank.tolerance) })}</p>
      )}
    </section>
  )
}
