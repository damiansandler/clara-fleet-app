// Serves the built app and forwards to Amplitude which screens and actions are used. It asks for a password only if
// DEMO_PASSWORD has one. It doesn't keep any data: the files a person uploads never leave their browser.
import { createHash, timingSafeEqual } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { relay } from './relay.js'

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.jsonl': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}

const hash = (text) => createHash('sha256').update(text).digest()

/** Any user name works. Only the password counts. */
function knowsPassword(request, password) {
  const [scheme, value = ''] = (request.headers.authorization ?? '').split(' ')
  if (scheme.toLowerCase() !== 'basic') return false
  const sent = Buffer.from(value, 'base64').toString('utf8')
  return timingSafeEqual(hash(sent.slice(sent.indexOf(':') + 1)), hash(password))
}

/** The first and last byte asked for. Anything it doesn't understand, like several pieces at once, gets the whole file. */
function pieceOf(header, size) {
  const [, from, to] = /^bytes=(\d*)-(\d*)$/.exec(header ?? '') ?? []
  if (!from && !to) return undefined
  const start = from ? Number(from) : Math.max(0, size - Number(to))
  const end = from && to ? Math.min(Number(to), size - 1) : size - 1
  if (from && to && Number(to) < start) return undefined
  return start < size ? { start, end } : 'outside'
}

export function createApp({ dir, password, measure }) {
  return createServer(async (request, response) => {
    const send = (status, text, headers = {}) =>
      response.writeHead(status, { 'content-type': 'text/plain; charset=utf-8', ...headers }).end(text)

    let path
    try {
      path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
    } catch {
      return send(400, 'Bad request')
    }
    if (path === '/health') return send(200, 'ok')
    const counts = path === '/relay/e' && request.method === 'POST'
    if (!counts && request.method !== 'GET' && request.method !== 'HEAD') return send(405, 'Method not allowed')
    if (password && !knowsPassword(request, password))
      return send(401, 'Password required', { 'www-authenticate': 'Basic realm="Clara Fleet demo", charset="UTF-8"' })
    if (counts) return relay(request, response, measure)

    const file = normalize(join(dir, path.endsWith('/') ? `${path}index.html` : path))
    const info = file.startsWith(normalize(dir) + sep) && !path.includes('\0') && (await stat(file).catch(() => null))
    if (!info || !info.isFile()) return send(404, 'Not found')

    // Safari asks for the films in pieces and doesn't play them if it gets the whole file instead.
    const piece = pieceOf(request.headers.range, info.size)
    if (piece === 'outside') return send(416, 'Range not satisfiable', { 'content-range': `bytes */${info.size}` })

    response.writeHead(piece ? 206 : 200, {
      'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
      'content-length': piece ? piece.end - piece.start + 1 : info.size,
      'accept-ranges': 'bytes',
      ...(piece && { 'content-range': `bytes ${piece.start}-${piece.end}/${info.size}` }),
      // Files in assets/ carry a code in their name that changes with their content.
      'cache-control': path.startsWith('/assets/') ? 'private, max-age=31536000, immutable' : 'no-cache',
      'x-content-type-options': 'nosniff',
      'x-robots-tag': 'noindex',
      'referrer-policy': 'no-referrer',
    })
    if (request.method === 'HEAD') return response.end()
    createReadStream(file, piece || undefined).on('error', () => response.destroy()).pipe(response)
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const password = process.env.DEMO_PASSWORD
  const port = Number(process.env.PORT ?? 3000)
  createApp({ dir: fileURLToPath(new URL('../dist', import.meta.url)), password }).listen(port, () =>
    console.log(`Clara Fleet on port ${port}, ${password ? 'with' : 'without'} password`),
  )
}
