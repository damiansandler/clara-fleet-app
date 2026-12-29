import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en.json'
import es from './es.json'
import ptBR from './pt-BR.json'

export const LANGUAGES = [
  { code: 'es', name: 'Español' },
  { code: 'en', name: 'English' },
  { code: 'pt-BR', name: 'Português' },
]

const KEY = 'clara-fleet-language'

/** Spanish until someone chooses another one. Some browsers don't allow storage: then it lasts until the page is reloaded. */
function remembered() {
  try {
    const code = localStorage.getItem(KEY)
    return LANGUAGES.some((l) => l.code === code) ? code! : 'es'
  } catch {
    return 'es'
  }
}

export function chooseLanguage(code: string) {
  try {
    localStorage.setItem(KEY, code)
  } catch {
    // It still changes on the screen.
  }
  return i18n.changeLanguage(code)
}

// Screen readers and the browser's own translator read it from the page.
i18n.on('languageChanged', (code) => {
  if (typeof document !== 'undefined') document.documentElement.lang = code
})

void i18n.use(initReactI18next).init({
  lng: remembered(),
  fallbackLng: 'es',
  resources: { es: { translation: es }, en: { translation: en }, 'pt-BR': { translation: ptBR } },
  interpolation: { escapeValue: false }, // React already escapes
})

export default i18n
