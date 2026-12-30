// Records the app being used, with a visible pointer that also moves the real mouse.
// Between two actions the screen doesn't change, so one picture is enough: the pointer, the zoom and the
// change from one screen to the next are drawn over it. The film comes out sharp, and the same every time.
import { spawn } from 'node:child_process'
import { once } from 'node:events'

export const SCREEN = { width: 1240, height: 776 }
const FILM = { width: 1200, height: 752 }
/** The screens of the Admin, without the menu on the left. */
const CONTENT = 1.24
const MENU = 240
const FPS = 25
const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2)
const mix = (a, b, x) => a + (b - a) * x

/** The page that draws each frame: the picture seen by the camera, the click and the pointer. */
const STUDIO = `<canvas id="c" width="${FILM.width}" height="${FILM.height}"></canvas><script>
const g = c.getContext('2d', { alpha: false }); const pics = {}
g.imageSmoothingQuality = 'high'
window.load = async (name, url) => { pics[name]?.close(); pics[name] = await createImageBitmap(await (await fetch(url)).blob()) }
window.shift = () => { pics.a?.close(); pics.a = pics.b; delete pics.b }
window.draw = ({ x, y, zoom, px, py, click, blend }) => {
  const W = ${SCREEN.width}, H = ${SCREEN.height}, k = ${FILM.width} / W * zoom
  const left = Math.min(Math.max(x - W / zoom / 2, 0), W - W / zoom), top = Math.min(Math.max(y - H / zoom / 2, 0), H - H / zoom)
  const paint = (p) => { const s = p.width / W; g.drawImage(p, left * s, top * s, W / zoom * s, H / zoom * s, 0, 0, c.width, c.height) }
  g.globalAlpha = 1; paint(pics.a)
  if (pics.b && blend > 0) { g.globalAlpha = blend; paint(pics.b); g.globalAlpha = 1 }
  const cx = (px - left) * k, cy = (py - top) * k
  if (click > 0 && click < 1) {
    g.beginPath(); g.arc(cx, cy, 9 + 28 * click, 0, 7); g.fillStyle = 'rgba(8,83,182,' + 0.35 * (1 - click) + ')'; g.fill()
  }
  g.save(); g.translate(cx, cy); const s = 1.5 * (click > 0 && click < 0.5 ? 0.88 : 1); g.scale(s, s)
  g.shadowColor = 'rgba(1,12,39,.35)'; g.shadowBlur = 6; g.shadowOffsetY = 2
  const arrow = new Path2D('M0 0 L0 17 L4.6 13 L7.6 19.6 L10.6 18.2 L7.7 11.8 L13.6 11.6 Z')
  g.fillStyle = '#13171c'; g.fill(arrow); g.shadowColor = 'transparent'; g.lineWidth = 1.4; g.strokeStyle = '#fff'; g.stroke(arrow); g.restore()
  return c.toDataURL('image/jpeg', 0.93).slice(23)
}</script>`

export async function film({ browser, page, file, poster }) {
  const studio = await browser.newPage({ viewport: FILM })
  await studio.setContent(STUDIO)
  const ffmpeg = spawn('ffmpeg', [
    '-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
    // yuv420p and the index at the start: it plays on every phone, before it has finished loading.
    '-an', '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', '31', '-pix_fmt', 'yuv420p', '-g', '250', '-movflags', '+faststart', file,
  ], { stdio: ['pipe', 'inherit', 'inherit'] })
  const ended = once(ffmpeg, 'close')

  let frames = 0
  const steps = []
  const now = { x: SCREEN.width / 2, y: SCREEN.height / 2, zoom: 1, px: SCREEN.width * 0.62, py: SCREEN.height * 0.6, click: 0, blend: 0 }
  let last
  const put = async (picture, times = 1) => {
    for (let i = 0; i < times; i++) {
      frames++
      if (!ffmpeg.stdin.write(picture)) await once(ffmpeg.stdin, 'drain')
    }
  }
  const draw = async () => {
    last = Buffer.from(await studio.evaluate((s) => window.draw(s), now), 'base64')
    await put(last)
  }
  const over = async (ms, change) => {
    const n = Math.max(1, Math.round((ms / 1000) * FPS))
    for (let i = 1; i <= n; i++) {
      change(i / n)
      await draw()
    }
  }
  const picture = async (name) => {
    const png = await page.screenshot({ animations: 'disabled', caret: 'hide' })
    await studio.evaluate(([n, u]) => window.load(n, u), [name, `data:image/png;base64,${png.toString('base64')}`])
  }
  const change = async (ms = 200) => {
    await picture('b')
    await over(ms, (x) => (now.blend = x))
    await studio.evaluate(() => window.shift())
    now.blend = 0
  }
  /** The middle of something on the screen, scrolling to it if it's out of sight. */
  const place = async (target, at = 0.5) => {
    const el = target.first()
    await el.waitFor({ state: 'visible', timeout: 8000 })
    await reveal(el)
    const b = await el.boundingBox()
    return { x: b.x + b.width * at, y: b.y + b.height / 2, box: b }
  }
  /** Scrolls the page (or the dialog) the way a wheel does. */
  const reveal = async (el) => {
    const { by, inDialog } = await el.evaluate((node) => {
      const dialog = node.closest('[role=dialog]')
      const r = node.getBoundingClientRect()
      const [top, bottom] = dialog ? [dialog.getBoundingClientRect().top, dialog.getBoundingClientRect().bottom] : [0, innerHeight]
      // The buttons of the phone stay at the bottom and cover what passes under them.
      const over = [...document.querySelectorAll('footer')].find((f) => getComputedStyle(f).position === 'sticky' && !f.contains(node))
      const limit = Math.min(bottom - (dialog ? 12 : 90), over && !dialog ? over.getBoundingClientRect().top - 12 : Infinity)
      const inside = r.top >= top + 70 && r.bottom <= limit
      return { by: inside ? 0 : r.top + r.height / 2 - (top + bottom) / 2, inDialog: Boolean(dialog) }
    })
    if (Math.abs(by) < 4) return
    const n = 14
    let done = 0
    for (let i = 1; i <= n; i++) {
      const to = by * ease(i / n)
      await el.evaluate((node, [d, dialog]) => (dialog ? node.closest('[role=dialog]') : window).scrollBy({ top: d, behavior: 'instant' }), [to - done, inDialog])
      done = to
      await picture('a')
      await draw()
      await put(last)
    }
  }
  /** Where the picture starts: after the menu, in the screens of the Admin. */
  let left = 0
  const inside = (v, size, z) => Math.min(Math.max(v, (size === SCREEN.width ? left : 0) + size / z / 2), size - size / z / 2)
  const travel = async (to, ms) => {
    // It starts from what is really seen, so it doesn't jump when it was against an edge.
    const from = { x: inside(now.x, SCREEN.width, now.zoom), y: inside(now.y, SCREEN.height, now.zoom), zoom: now.zoom }
    const goal = { x: inside(to.x, SCREEN.width, to.zoom), y: inside(to.y, SCREEN.height, to.zoom), zoom: to.zoom }
    await over(ms, (x) => {
      for (const k of ['x', 'y', 'zoom']) now[k] = mix(from[k], goal[k], ease(x))
    })
  }
  const settle = () => page.waitForTimeout(260)

  const self = {
    /** What was prepared off camera ends here, and the film starts. */
    async start({ content } = {}) {
      if (content) left = MENU
      if (content) Object.assign(now, { x: SCREEN.width, y: 0, zoom: CONTENT })
      await settle()
      await page.mouse.move(now.px, now.py)
      await picture('a')
      await draw()
    },
    /** From here on it's the next step of the topic. */
    step() {
      steps.push(Math.round((frames / FPS) * 100) / 100)
    },
    hold: (ms) => put(last, Math.round((ms / 1000) * FPS)),
    /** Gets the camera closer to something. With nothing, back to the whole screen. */
    async look(target, zoom = 1.45, ms = 700) {
      if (!target) left = 0
      await travel(target ? { ...(await place(target)), zoom } : { x: SCREEN.width / 2, y: SCREEN.height / 2, zoom: 1 }, ms)
    },
    /** Back to the whole screen of the Admin, near the pointer or something else. */
    async content(target, ms = 500) {
      left = MENU
      const y = target ? (await place(target)).y : now.py
      await travel({ x: SCREEN.width, y, zoom: CONTENT }, ms)
    },
    /** Moves the pointer over something. `at` says how far from its left edge. */
    async point(target, at = 0.5) {
      const to = await place(target, at)
      // If it's outside of what the camera sees, the camera goes first.
      const seen = (v, c, size) => Math.abs(v - inside(c, size, now.zoom)) < size / now.zoom / 2 - 24
      if (!seen(to.x, now.x, SCREEN.width) || !seen(to.y, now.y, SCREEN.height))
        await travel({ x: seen(to.x, now.x, SCREEN.width) ? now.x : to.x, y: to.y, zoom: now.zoom }, 500)
      const from = { x: now.px, y: now.py }
      const far = Math.hypot(to.x - from.x, to.y - from.y)
      await over(Math.min(950, 350 + far), (x) => {
        now.px = mix(from.x, to.x, ease(x))
        now.py = mix(from.y, to.y, ease(x)) - Math.sin(Math.PI * x) * Math.min(24, far / 14)
      })
      await page.mouse.move(to.x, to.y)
      await settle()
      await change(100)
    },
    async click(target, at) {
      await self.point(target, at)
      await self.hold(160)
      await page.mouse.down()
      await page.mouse.up()
      await settle()
      await over(280, (x) => (now.click = x))
      now.click = 0
      await change()
    },
    async type(target, text) {
      await self.click(target)
      await target.first().fill('')
      for (const letter of text) {
        await page.keyboard.type(letter)
        await change(40)
        await self.hold(60)
      }
    },
    /** The list of a menu is drawn by the system and doesn't show in the picture: only the choice does. */
    async choose(target, value) {
      await self.point(target)
      await over(280, (x) => (now.click = x))
      now.click = 0
      await target.first().selectOption(value)
      await settle()
      await change()
    },
    async set(target, value) {
      await self.point(target)
      await target.first().fill(value)
      await settle()
      await change()
    },
    async end(ms = 1900) {
      await self.hold(ms)
      ffmpeg.stdin.end()
      const [code] = await ended
      if (code) throw new Error(`ffmpeg could not write ${file}`)
      await studio.close()
      const still = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(poster.at ?? 0), '-i', file, '-frames:v', '1', '-vf', 'scale=1080:-2', '-c:v', 'libwebp', '-quality', '72', poster.file], { stdio: 'inherit' })
      if ((await once(still, 'close'))[0]) throw new Error(`ffmpeg could not write ${poster.file}`)
      return { steps, length: Math.round((frames / FPS) * 100) / 100 }
    },
  }
  return self
}
