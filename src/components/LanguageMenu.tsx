import { ChevronDown, Globe } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { chooseLanguage, LANGUAGES } from '@/i18n'
import { ChoiceMenu } from './ChoiceMenu'

/** On a phone only the globe is shown. */
export function LanguageMenu({ className }: { className?: string }) {
  const { t, i18n } = useTranslation()
  const now = LANGUAGES.find((l) => l.code === i18n.language) ?? LANGUAGES[0]
  return (
    <ChoiceMenu
      value={now.code}
      choices={LANGUAGES.map((l) => ({ value: l.code, name: l.name, lang: l.code }))}
      onChoose={(code) => void chooseLanguage(code)}
    >
      <button type="button" className={className} aria-label={`${t('bar.language')}: ${now.name}`}>
        <Globe className="size-[18px] shrink-0" strokeWidth={1.5} aria-hidden />
        <span className="max-lg:hidden">{now.name}</span>
        <ChevronDown className="size-4 max-lg:hidden" strokeWidth={1.5} aria-hidden />
      </button>
    </ChoiceMenu>
  )
}
