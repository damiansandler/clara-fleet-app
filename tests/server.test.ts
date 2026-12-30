import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { request, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { createApp } from '../server/index.js'

const base = mkdtempSync(join(tmpdir(), 'clara-'))
const dir = join(base, 'dist')
let server: Server

beforeAll(async () => {
  mkdirSync(join(dir, 'assets'), { recursive: true })
  writeFileSync(join(dir, 'index.html'), 'the app')
  writeFileSync(join(dir, 'assets/a.js'), 'code')
  writeFileSync(join(base, 'secret.txt'), 'secret')
  server = createApp({ dir, password: 'clave ñ: 1' })
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))
})
afterAll(() => void server.close())

/** Sends the path as it is: fetch would clean the ".." before sending it. */
const get = (path: string, password?: string, method = 'GET', range?: string) =>
  new Promise<{ status?: number; text: string }>((resolve, reject) => {
    const headers = {
      ...(password != null && { authorization: `Basic ${Buffer.from(`clara:${password}`).toString('base64')}` }),
      ...(range && { range }),
    }
    request({ port: (server.address() as AddressInfo).port, host: '127.0.0.1', path, method, headers }, (r) => {
      let text = ''
      r.on('data', (part) => (text += part)).on('end', () => resolve({ status: r.statusCode, text }))
    }).on('error', reject).end()
  })

test('gives nothing without the right password', async () => {
  expect((await get('/')).status).toBe(401)
  expect((await get('/', 'otra')).status).toBe(401)
  expect((await get('/assets/a.js', '')).status).toBe(401)
  expect((await get('/health')).text).toBe('ok')
})

test('gives the app with the password, and nothing outside its folder', async () => {
  const good = 'clave ñ: 1'
  expect(await get('/', good)).toEqual({ status: 200, text: 'the app' })
  expect(await get('/assets/a.js', good)).toEqual({ status: 200, text: 'code' })
  for (const path of ['/../secret.txt', '/%2e%2e/secret.txt', '/..%2fsecret.txt', '/assets/../../secret.txt', '/assets', '/no', '/%00'])
    expect((await get(path, good)).status, path).toBe(404)
  expect((await get('/%', good)).status).toBe(400)
  expect((await get('/', good, 'POST')).status).toBe(405)
})

test('gives a film in pieces, which is how Safari asks for it', async () => {
  const piece = (range: string) => get('/assets/a.js', 'clave ñ: 1', 'GET', range)
  expect(await piece('bytes=0-1')).toEqual({ status: 206, text: 'co' })
  expect(await piece('bytes=2-')).toEqual({ status: 206, text: 'de' })
  expect(await piece('bytes=2-99')).toEqual({ status: 206, text: 'de' })
  expect(await piece('bytes=-3')).toEqual({ status: 206, text: 'ode' })
  expect((await piece('bytes=9-')).status).toBe(416)
  for (const whole of ['bytes=0-0,2-3', 'bytes=3-1', 'lines=1-2']) expect(await piece(whole), whole).toEqual({ status: 200, text: 'code' })
})
