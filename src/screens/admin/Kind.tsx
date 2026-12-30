import { useTranslation } from 'react-i18next'
import { type Section, SECTION_ICON } from './sections'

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

/** The title of a section of the menu, with the icon it has there. */
export function SectionTitle({ of }: { of: Section }) {
  const { t } = useTranslation()
  const Icon = SECTION_ICON[of]
  return (
    <div className="mb-1.5 flex items-center gap-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-info-bg text-info"><Icon className="size-5" strokeWidth={1.75} aria-hidden /></span>
      <h1 tabIndex={-1}>{t(`nav.${of}`)}</h1>
    </div>
  )
}
