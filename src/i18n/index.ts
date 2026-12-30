import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { track } from '../lib/track'
import en from './en.json'
import es from './es.json'
import ptBR from './pt-BR.json'

export const LANGUAGES = [
  { code: 'es', name: 'Español' },
  { code: 'en', name: 'English' },
  { code: 'pt-BR', name: 'Português' },
]

const KEY = 'clara-fleet-language'

const known = (code: string | null) => LANGUAGES.find((l) => l.code.toLowerCase() === code?.toLowerCase())?.code

/** The website opens the app in the language someone was reading, with ?lang= in the link. */
function fromLink() {
  if (typeof location === 'undefined') return undefined
  const url = new URL(location.href)
  const code = known(url.searchParams.get('lang'))
  if (!code) return undefined
  remember(code)
  // Out of the address, so that it doesn't win over what is chosen later.
  url.searchParams.delete('lang')
  try {
    history.replaceState(history.state, '', url)
  } catch {
    // A page inside another one may not be allowed to.
  }
  return code
}

/** Some browsers don't allow storage: then the language lasts until the page is reloaded. */
function remembered() {
  try {
    return known(localStorage.getItem(KEY))
  } catch {
    return undefined
  }
}

function remember(code: string) {
  try {
    localStorage.setItem(KEY, code)
  } catch {
    // It still changes on the screen.
  }
}

/** The website this app is opened from, in the same language */
const WEBSITE = 'https://clara-fleet.up.railway.app/'
export const websiteIn = (code: string) => WEBSITE + ({ es: 'es/', 'pt-BR': 'pt/' }[code] ?? '')

export function chooseLanguage(code: string) {
  remember(code)
  track('Language Changed', { to: code })
  return i18n.changeLanguage(code)
}

// Screen readers and the browser's own translator read it from the page.
i18n.on('languageChanged', (code) => {
  if (typeof document !== 'undefined') document.documentElement.lang = code
})

void i18n.use(initReactI18next).init({
  lng: fromLink() ?? remembered() ?? 'es',
  fallbackLng: 'es',
  resources: { es: { translation: es }, en: { translation: en }, 'pt-BR': { translation: ptBR } },
  interpolation: { escapeValue: false }, // React already escapes
})

export default i18n
