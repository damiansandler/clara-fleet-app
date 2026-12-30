import { useTranslation } from 'react-i18next'
import { SECTION_ICON } from './sections'

/** What a page is about, above its name: a plate or a code alone doesn't say it. */
export function Kind({ of }: { of: 'purchases' | 'vehicles' | 'drivers' | 'cards' | 'stations' }) {
  const { t } = useTranslation()
  const Icon = SECTION_ICON[of]
  return (
    <p className="mb-1.5 flex items-center gap-2 text-[13px] font-semibold text-muted-foreground">
      <span className="grid size-7 place-items-center rounded-md bg-info-bg text-info"><Icon className="size-4" strokeWidth={1.75} aria-hidden /></span>
      {t(`nav.one.${of}`)}
    </p>
  )
}
