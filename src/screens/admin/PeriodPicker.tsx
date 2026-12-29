import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { Button } from '@/components/ui'
import { dateRange } from '@/lib/format'

const input =
  'h-10 rounded-md border border-input bg-background px-3 text-foreground aria-invalid:border-destructive max-md:h-11 max-md:w-full max-md:text-base'

export function PeriodPicker() {
  const { t } = useTranslation()
  const { model, view, setView } = useApp()
  const all = model.period
  const { from, to } = view.period
  // What is being typed when it isn't a usable date yet
  const [draft, setDraft] = useState<{ side: 'from' | 'to'; text: string } | null>(null)

  const change = (side: 'from' | 'to', text: string) => {
    if (!text || text < all.from || text > all.to) return setDraft({ side, text })
    setDraft(null)
    const period = { ...view.period, [side]: text }
    // If they cross, the other one follows.
    if (period.from > period.to) period[side === 'from' ? 'to' : 'from'] = text
    setView({ period })
  }
  const field = (side: 'from' | 'to') => (
    <label className="grid gap-1 text-[13px] font-medium text-muted-foreground max-md:flex-[1_1_130px]">
      {t(`period.${side}`)}
      <input
        type="date"
        className={input}
        min={all.from}
        max={all.to}
        value={draft?.side === side ? draft.text : view.period[side]}
        aria-invalid={draft?.side === side || undefined}
        aria-describedby="period-note"
        onChange={(e) => change(side, e.target.value)}
        onBlur={() => setDraft(null)}
      />
    </label>
  )
  const range = dateRange(all.from, all.to)
  return (
    <div className="grid gap-1 max-md:w-full">
      <div className="flex flex-wrap items-end gap-2">
        {field('from')}
        {field('to')}
        <Button
          variant="secondary"
          disabled={from === all.from && to === all.to}
          onClick={() => {
            setDraft(null)
            setView({ period: all })
          }}
        >
          {t('period.all')}
        </Button>
      </div>
      <small id="period-note" className="text-[13px] text-subtle-foreground">
        {t(draft ? 'period.invalid' : 'period.available', { range })}
      </small>
    </div>
  )
}
