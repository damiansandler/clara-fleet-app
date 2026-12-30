import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { expect, test, vi } from 'vitest'
import { createApp } from '../server/index.js'
import { arrivalOf, screenOf, startTracking } from '../src/lib/track'

const sent = vi.hoisted(() => [] as unknown[][])
vi.mock('@amplitude/analytics-browser/lite', () => ({
  init: () => ({ promise: Promise.resolve() }),
  identify: () => {},
  Identify: class {
    setOnce() {
      return this
    }
  },
  track: (name: string, props: { page?: string }) => sent.push([name, props.page]),
}))

test('a screen is named without the codes of its address', () => {
  expect(screenOf('')).toEqual({ page: 'start' })
  expect(screenOf('#/admin')).toEqual({ page: 'dashboard', role: 'admin' })
  expect(screenOf('#/admin/cargas/OP010250?volver=admin')).toEqual({ page: 'fill-up', role: 'admin' })
  expect(screenOf('#/admin/vehiculos/V-1')).toEqual({ page: 'vehicle', role: 'admin' })
  expect(screenOf('#/admin/reglas?flota=F01')).toEqual({ page: 'rules', role: 'admin' })
  expect(screenOf('#/admin/ACME')).toEqual({ page: 'dashboard', role: 'admin' })
  expect(screenOf('#/conductor/D123/N1')).toEqual({ page: 'driver', role: 'driver' })
  expect(screenOf('#/ayuda/temas/exportar')).toEqual({ page: 'help' })
})

test('the start screen counts when the app opens, though its address has nothing after the domain', async () => {
  const href = 'https://clara-fleet-app.up.railway.app/'
  const store = { getItem: () => null, setItem: () => {}, removeItem: () => {} }
  vi.stubGlobal('window', {
    location: { href, hash: '', search: '', hostname: new URL(href).hostname, origin: new URL(href).origin },
    addEventListener: () => {}, localStorage: store, sessionStorage: store,
  })
  vi.stubGlobal('navigator', {})
  vi.stubGlobal('document', { documentElement: { lang: 'en' } })
  try {
    startTracking()
    await vi.waitFor(() => expect(sent).toEqual([['Page Viewed', 'start']]))
  } finally {
    vi.unstubAllGlobals()
  }
})

test('the visit goes on from the website only with a recent link', () => {
  const link = (until: number) => `?ampDeviceId=0a1b2c3d-1111&ampSessionId=1700&ampTimestamp=${until}&ref=Email&internal=1`
  expect(arrivalOf(link(2000), 1000)).toEqual({ visit: { deviceId: '0a1b2c3d-1111', sessionId: 1700 }, ref: 'email', internal: true })
  expect(arrivalOf(link(500), 1000).visit).toEqual({})
  expect(arrivalOf('?ampDeviceId=<script>&ampTimestamp=2000', 1000)).toEqual({ visit: {}, ref: undefined, internal: undefined })
  expect(arrivalOf('?internal=off', 1000).internal).toBe(false)
})

test('the server forwards the events of this project and nothing else', async () => {
  const got: { events: unknown[] }[] = []
  const listen = async (server: ReturnType<typeof createServer>) => {
    await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))
    return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  }
  const amplitude = createServer(async (request, response) => {
    let text = ''
    for await (const part of request) text += part
    got.push(JSON.parse(text))
    response.end('{"code":200}')
  })
  const app = createApp({ dir: tmpdir(), measure: { key: 'ours', to: await listen(amplitude) } })
  const at = `${await listen(app)}/relay/e`
  const post = async (body: string, headers = {}) => (await fetch(at, { method: 'POST', body, headers })).status

  expect(await post('{"api_key":"ours","events":[{"event_type":"Page Viewed","ip":"$remote"}]}', { 'x-forwarded-for': '203.0.113.7, 10.0.0.1' })).toBe(200)
  expect(got[0].events).toEqual([{ event_type: 'Page Viewed', ip: '203.0.113.7' }])
  for (const body of ['', 'null', '{"api_key":"other","events":[]}', '{"api_key":"ours"}']) expect(await post(body), body).toBe(400)
  const tooBig = await fetch(at, { method: 'POST', body: 'x'.repeat(600 * 1024) })
  expect([tooBig.status, tooBig.headers.get('connection')], 'the connection is not used again').toEqual([413, 'close'])
  expect(got).toHaveLength(1)

  amplitude.closeAllConnections()
  await new Promise((done) => amplitude.close(done))
  expect(await post('{"api_key":"ours","events":[]}'), 'without Amplitude the app goes on').toBe(502)
  app.closeAllConnections()
  app.close()
})
