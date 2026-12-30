import { useTranslation } from 'react-i18next'
import { FILES } from './film-files'
import films from './films.json'
import en from './texts/en.json'
import es from './texts/es.json'
import ptBR from './texts/pt-BR.json'

export type Texts = typeof es
export type TableText = { head: string[]; rows: string[][] }
export type Block = string | { table: TableText }
export type TopicId = keyof Texts['topics']
export type Tab = keyof Texts['tabs']
export type SectionId = keyof Texts['reference']['sections']

const TEXTS: Record<string, unknown> = { es, en, 'pt-BR': ptBR }
const TIMES: Record<string, Record<string, { length: number; steps: number[] }>> = films

export const TABS: Tab[] = ['producto', 'como-funciona', 'consultar']

/** What each topic shows. Its words are in texts/, and what happens in its film, in scripts/guide/films.mjs. */
export const TOPICS: { group: keyof Texts['groups']; id: TopicId; who: keyof Texts['who']; film?: string; simulated?: true }[] = [
  { group: 'before', id: 'pedir', who: 'driver', film: 'request' },
  { group: 'before', id: 'mensaje', who: 'driver', film: 'talk', simulated: true },
  { group: 'before', id: 'sin-senal', who: 'driver', film: 'signal', simulated: true },
  { group: 'before', id: 'autorizar', who: 'both', film: 'authorize' },
  { group: 'after', id: 'simular', who: 'admin', film: 'simulate', simulated: true },
  { group: 'after', id: 'prioridades', who: 'admin', film: 'priorities' },
  { group: 'after', id: 'resolver', who: 'admin', film: 'resolve' },
  { group: 'after', id: 'evidencia', who: 'admin', film: 'evidence' },
  { group: 'after', id: 'exportar', who: 'admin', film: 'export' },
  { group: 'after', id: 'reportes', who: 'admin', film: 'report' },
  { group: 'setup', id: 'reglas', who: 'admin', film: 'rule' },
  { group: 'setup', id: 'tarjetas', who: 'admin', film: 'card' },
  { group: 'setup', id: 'vehiculos', who: 'admin', film: 'vehicle' },
  { group: 'setup', id: 'costos', who: 'admin', film: 'cost' },
  { group: 'setup', id: 'precios', who: 'admin', film: 'price' },
  { group: 'setup', id: 'tanques', who: 'admin', film: 'tank' },
  { group: 'setup', id: 'datos', who: 'admin' },
]

const language = (code: string) => (code in TEXTS ? code : 'es')

export const useGuide = () => TEXTS[language(useTranslation().i18n.language)] as Texts

/** The film in the language of the page. A version of the app without films shows only the steps. */
export function useFilm(name?: string) {
  const lang = language(useTranslation().i18n.language)
  const times = name && TIMES[name]?.[lang]
  const video = FILES[`./films/${lang}/${name}.mp4`]
  if (!times || !video) return undefined
  return { ...times, video, poster: FILES[`./films/${lang}/${name}.webp`] }
}
