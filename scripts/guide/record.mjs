// Records the films of the guide, in the three languages, from the built app:
//   npm run build && npm start      (in one terminal)
//   node scripts/guide/record.mjs   (in another; add names to record only some: request price)
// It needs two things that the app doesn't: Playwright (`npm i --no-save playwright`) and ffmpeg.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { film, SCREEN } from './camera.mjs'
import { FILMS } from './films.mjs'

const { chromium } = createRequire(import.meta.url)('playwright')
const root = new URL('../../', import.meta.url)
const base = process.env.APP_URL ?? 'http://localhost:3000'
const names = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const only = process.argv.find((a) => a.startsWith('--lang='))?.slice(7)
const LANGUAGES = [['es', 'es-MX'], ['en', 'en-US'], ['pt-BR', 'pt-BR']].filter(([l]) => !only || l === only)
const times = new URL('src/guide/films.json', root)
const known = JSON.parse(await readFile(times, 'utf8').catch(() => '{}'))

const asked = names.length ? names : Object.keys(FILMS)
const jobs = LANGUAGES.flatMap(([language, locale]) =>
  asked.map((name) => ({ language, locale, name })),
)
let failed = 0
async function worker() {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const { language, locale, name } = job
    const texts = JSON.parse(await readFile(new URL(`src/i18n/${language}.json`, root), 'utf8'))
    const say = (key) => {
      const text = key.split('.').reduce((o, k) => o?.[k], texts)
      if (typeof text !== 'string') throw new Error(`${language}: there is no text for ${key}`)
      return text
    }
    const dir = new URL(`src/guide/films/${language}/`, root)
    await mkdir(dir, { recursive: true })
    // The dates of the forms follow the language of the browser, not the one of the page.
    const browser = await chromium.launch({ args: [`--lang=${locale}`], env: { ...process.env, LANGUAGE: locale.replace('-', '_') } })
    const context = await browser.newContext({ viewport: SCREEN, deviceScaleFactor: 2, locale, acceptDownloads: true, reducedMotion: 'reduce' })
    const page = await context.newPage()
    try {
      const camera = await film({
        browser, page,
        file: fileURLToPath(new URL(`${name}.mp4`, dir)),
        poster: { file: fileURLToPath(new URL(`${name}.webp`, dir)) },
      })
      const visit = async (path) => {
        await page.goto(`${base}/?lang=${language}#/${path}`)
        await page.locator('main h1').first().waitFor()
      }
      await FILMS[name]({ page, film: camera, say, visit })
      const { steps, length } = await camera.end()
      ;(known[name] ??= {})[language] = { length, steps }
      console.log(`${language} ${name}: ${length} s, ${steps.length} steps`)
    } catch (error) {
      failed++
      await page.screenshot({ path: `/tmp/guide-${language}-${name}.png` }).catch(() => {})
      console.error(`${language} ${name} failed: ${error.message}`)
    }
    await browser.close()
  }
}
await Promise.all(Array.from({ length: Number(process.env.WORKERS ?? 4) }, worker))
// Read again: another run may have finished with another language in the meantime.
const now = JSON.parse(await readFile(times, 'utf8').catch(() => '{}'))
for (const name of asked) for (const [l] of LANGUAGES) if (known[name]?.[l]) now[name] = { ...now[name], [l]: known[name][l] }
const sorted = Object.fromEntries(Object.keys(FILMS).filter((n) => now[n]).map((n) => [n, now[n]]))
await writeFile(times, `${JSON.stringify(sorted, null, 2)}\n`)
process.exit(failed ? 1 : 0)
