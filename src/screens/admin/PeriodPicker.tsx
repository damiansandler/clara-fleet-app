import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { Button } from '@/components/ui'
import { dateRange } from '@/lib/format'
import type { Period } from '@/metrics/spending'

const input =
  'h-10 rounded-md border border-input bg-card px-3 text-foreground aria-invalid:border-destructive max-md:h-11 max-md:w-full max-md:text-base'

/** Any date can be chosen, also without data. A year still being typed, such as 0202, can't. */
const MIN = '2000-01-01'
const MAX = '2099-12-31'

export function PeriodPicker() {
  const { t } = useTranslation()
  const { model, view, setView } = useApp()
  const all = model.period
  const { from, to } = view.period
  // What is being typed when it isn't a usable date yet
  const [draft, setDraft] = useState<{ side: 'from' | 'to'; text: string } | null>(null)

  // Where it started: a month half typed (1 on the way to 12) must not leave the other date moved
  const [start, setStart] = useState<Period | null>(null)

  const change = (side: 'from' | 'to', text: string) => {
    if (!text || text < MIN || text > MAX) return setDraft({ side, text })
    setDraft(null)
    const period = { ...(start ?? view.period), [side]: text }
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
        min={MIN}
        max={MAX}
        value={draft?.side === side ? draft.text : view.period[side]}
        aria-invalid={draft?.side === side || undefined}
        aria-describedby="period-note"
        onChange={(e) => change(side, e.target.value)}
        onFocus={() => setStart(view.period)}
        onBlur={() => {
          setDraft(null)
          setStart(null)
        }}
      />
    </label>
  )
  const range = dateRange(all.from, all.to)
  return (
    <div className="grid gap-1 max-md:w-full">
      <div className="flex flex-wrap items-end gap-2">
        {field('from')}
        {field('to')}
        {(from !== all.from || to !== all.to) && (
          <Button
            variant="secondary"
            onClick={() => {
              setDraft(null)
              setView({ period: all })
            }}
          >
            {t('period.all')}
          </Button>
        )}
      </div>
      <small id="period-note" className="text-[13px] text-subtle-foreground">
        {t(draft ? 'period.invalid' : 'period.available', { range })}
      </small>
    </div>
  )
}
