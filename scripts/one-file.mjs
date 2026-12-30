// Builds the app as a single HTML file, with the example data inside.
// It opens with a double click: nothing to install, no server.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const root = new URL('../', import.meta.url)
const out = fileURLToPath(new URL('dist-single/', root))
const NAMES = [
  'fleets.csv', 'fleet_weeks.csv', 'vehicles.csv', 'credentials.csv',
  'assignments.csv', 'policies.csv', 'sites.csv', 'events.jsonl',
]

await build({
  root: fileURLToPath(root),
  logLevel: 'warn',
  plugins: [
    viteSingleFile(),
    // The films of the help weigh more than all the rest: here it shows only their steps.
    { name: 'no-films', enforce: 'pre', load: (id) => (id.endsWith('/guide/film-files.ts') ? 'export const FILES = {}' : undefined) },
  ],
  build: { outDir: out, emptyOutDir: true, copyPublicDir: false, assetsInlineLimit: () => true },
})

const samples = await Promise.all(
  NAMES.map(async (name) => {
    const text = await readFile(new URL(`public/sample-data/${name}`, root), 'utf8')
    // Neither of these can end or change the script element that holds the data.
    if (/<\/script|<!--/i.test(text)) throw new Error(`${name} can't go inside a page as it is`)
    return `<script type="text/plain" id="sample:${name}">${text}</script>`
  }),
)
// The plugin leaves the tab icon out, as a separate file.
const icon = await readFile(new URL('src/assets/favicon.png', root), 'base64')
const page = (await readFile(`${out}index.html`, 'utf8')).replace(/(<link rel="icon"[^>]*href=")[^"]*/, `$1data:image/png;base64,${icon}`)
const at = page.indexOf('<div id="root">')
await mkdir(out, { recursive: true })
await writeFile(`${out}clara-fleet.html`, page.slice(0, at) + samples.join('\n') + '\n' + page.slice(at))
console.log(`${out}clara-fleet.html`)
