import { expect, test } from 'vitest'
import { existsSync } from 'node:fs'
import { TOPICS } from '../src/guide/content'
import films from '../src/guide/films.json'
import en from '../src/guide/texts/en.json'
import es from '../src/guide/texts/es.json'
import ptBR from '../src/guide/texts/pt-BR.json'
import i18n from '../src/i18n'

const LANGUAGES = { es, en, 'pt-BR': ptBR }
const texts = (node: unknown, path = ''): [string, string][] =>
  typeof node === 'string' ? [[path, node]] : Object.entries(node as object).flatMap(([k, v]) => texts(v, `${path}/${k}`))
const names = (text: string) => [...text.matchAll(/\[\[(.+?)\]\]/g)].map((m) => m[1]).sort()

test('the guide says the same in the three languages, with the same names of the app inside', () => {
  const spanish = texts(es)
  for (const other of [texts(en), texts(ptBR)]) {
    expect(other.map(([k]) => k)).toEqual(spanish.map(([k]) => k))
    const by = new Map(other)
    expect(spanish.filter(([k, v]) => names(v).join() !== names(by.get(k)!).join()).map(([k]) => k)).toEqual([])
  }
})

test('every name of the app that the guide mentions is a text of the app, without values to fill in', () => {
  for (const [lng, guide] of Object.entries(LANGUAGES)) {
    const t = i18n.getFixedT(lng)
    const used = new Set(texts(guide).flatMap(([, v]) => names(v)))
    expect([...used].filter((k) => !i18n.exists(k, { lng, fallbackLng: [] }) || t(k).includes('{{')), lng).toEqual([])
    expect(texts(guide).filter(([, v]) => v.split('**').length % 2 === 0), lng).toEqual([])
  }
})

test('every topic has its place, and its film shows as many steps as the text, in the three languages', () => {
  expect(TOPICS.map((x) => x.id).sort()).toEqual(Object.keys(es.topics).sort())
  for (const { id, film } of TOPICS) {
    if (!film) continue
    for (const [lng, guide] of Object.entries(LANGUAGES)) {
      const { steps, length } = films[film as keyof typeof films][lng as 'es']
      expect(steps.length, `${film} ${lng}`).toBe(guide.topics[id].steps.length)
      expect([...steps, length], `${film} ${lng}`).toEqual([...steps, length].sort((a, b) => a - b))
      for (const type of ['mp4', 'webp']) expect(existsSync(`src/guide/films/${lng}/${film}.${type}`), `${film} ${lng}`).toBe(true)
    }
  }
})
