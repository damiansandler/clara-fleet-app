// Forwards to Amplitude what the app counts (src/lib/track.ts). Only events of this project go through, and nothing is kept here.
import { Buffer } from 'node:buffer'

const AMPLITUDE = 'https://api2.amplitude.com/2/httpapi'
const KEY = '2464db35f6589396a3bfdd15e76ec64a'
const LIMIT = 512 * 1024

/** The visitor's address goes along so that Amplitude can tell the country. `key` and `to` change only in the tests. */
export async function relay(request, response, { key = KEY, to = AMPLITUDE } = {}) {
  const answer = (status, text = '') => response.writeHead(status, { 'content-type': 'application/json' }).end(text)
  try {
    let size = 0
    const chunks = []
    for await (const chunk of request) {
      size += chunk.length
      // The rest is not read, so this connection cannot carry another request.
      if (size > LIMIT) return response.setHeader('connection', 'close'), answer(413)
      chunks.push(chunk)
    }
    let body
    try {
      body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    } catch {
      return answer(400)
    }
    if (body?.api_key !== key || !Array.isArray(body.events)) return answer(400)
    const ip = request.headers['x-real-ip'] || String(request.headers['x-forwarded-for'] ?? '').split(',')[0].trim()
    const events = ip ? body.events.map((e) => ({ ...e, ip })) : body.events
    const reply = await fetch(to, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...body, events }),
      signal: AbortSignal.timeout(10_000),
    })
    answer(reply.status, await reply.text())
  } catch (error) {
    console.warn('Amplitude did not take the events:', error.message)
    if (!response.headersSent) answer(502)
  }
}
