import { Maximize, Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import { useFilm, useGuide } from './content'
import { Rich } from './parts'

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const control = 'grid size-10 place-items-center rounded-full bg-sidebar/85 text-white hover:bg-sidebar max-md:size-11'
const icon = { className: 'size-4.5', strokeWidth: 1.75, 'aria-hidden': true }

/** The steps of a topic and, above them, the film that shows them. It plays by itself while it's in sight, always without sound. */
export function Film({ name, title, steps }: { name?: string; title: string; steps: string[] }) {
  const film = useFilm(name)
  if (!film) return <Steps steps={steps} />
  // Another language is another film: it starts over.
  return <Player key={film.video} film={film} title={title} steps={steps} />
}

function Steps({ steps }: { steps: string[] }) {
  return (
    <ol className="grid gap-2.5">
      {steps.map((s, i) => (
        <li key={s} className="flex gap-3">
          <Number n={i + 1} />
          <span><Rich>{s}</Rich></span>
        </li>
      ))}
    </ol>
  )
}

const Number = ({ n, on }: { n: number; on?: boolean }) => (
  <span
    aria-hidden
    className={cn('grid size-5.5 shrink-0 place-items-center rounded-full text-xs font-semibold', on ? 'bg-primary text-white' : 'bg-neutral-bg text-neutral')}
  >
    {n}
  </span>
)

function Player({ film, title, steps }: { film: NonNullable<ReturnType<typeof useFilm>>; title: string; steps: string[] }) {
  const g = useGuide()
  const video = useRef<HTMLVideoElement>(null)
  const bars = useRef<(HTMLSpanElement | null)[]>([])
  /** If the person stopped it, it doesn't start again by itself. */
  const stopped = useRef(false)
  const [playing, setPlaying] = useState(false)
  const [step, setStep] = useState(0)

  const paint = () => {
    const time = video.current?.currentTime ?? 0
    let at = 0
    film.steps.forEach((from, i) => {
      if (i > 0 && time >= from) at = i
      const start = i ? from : 0
      const end = film.steps[i + 1] ?? film.length
      const bar = bars.current[i]
      if (bar) bar.style.transform = `scaleX(${Math.min(1, Math.max(0, (time - start) / (end - start)))})`
    })
    setStep(at)
  }

  useEffect(() => {
    if (!playing) return
    let frame = requestAnimationFrame(function next() {
      paint()
      frame = requestAnimationFrame(next)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing])

  useEffect(() => {
    const el = video.current!
    const sight = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.6) return el.pause()
        // A browser that doesn't let it start leaves the button to do it.
        if (!stopped.current && !still()) el.play().catch(() => {})
      },
      { threshold: [0, 0.6] },
    )
    sight.observe(el)
    const full = () => (el.controls = document.fullscreenElement === el)
    document.addEventListener('fullscreenchange', full)
    return () => {
      sight.disconnect()
      document.removeEventListener('fullscreenchange', full)
    }
  }, [])

  const play = () => {
    stopped.current = false
    video.current!.play().catch(() => {})
  }
  const toggle = () => {
    if (video.current!.paused) return play()
    stopped.current = true
    video.current!.pause()
  }
  const enlarge = () => {
    const el = video.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void }
    // The iPhone only knows its own way, and only once the film has started to load.
    if (el.requestFullscreen) el.requestFullscreen().catch(() => {})
    else el.webkitEnterFullscreen?.()
    play()
  }

  return (
    <div className="grid gap-3">
      <div className="relative overflow-hidden rounded-lg border bg-muted">
        <video
          ref={video}
          src={film.video}
          poster={film.poster}
          aria-label={g.video.replace('{{title}}', title)}
          className="block aspect-[1200/752] w-full"
          width={1200}
          height={752}
          preload="none"
          muted
          loop
          playsInline
          onClick={() => !document.fullscreenElement && toggle()}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onSeeked={paint}
        />
        <div className="absolute right-2.5 bottom-2.5 flex gap-1.5">
          <button type="button" className={control} aria-label={playing ? g.pause : g.play} onClick={toggle}>
            {playing ? <Pause {...icon} /> : <Play {...icon} />}
          </button>
          <button type="button" className={control} aria-label={g.enlarge} onClick={enlarge}>
            <Maximize {...icon} />
          </button>
        </div>
      </div>
      <ol aria-label={g.steps} className={cn('grid gap-x-4 gap-y-1', steps.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3')}>
        {steps.map((s, i) => (
          <li key={s}>
            <button
              type="button"
              aria-current={step === i ? 'step' : undefined}
              onClick={() => {
                video.current!.currentTime = film.steps[i]
                play()
              }}
              className="grid h-full w-full content-start gap-2 rounded-md py-2 text-left max-lg:min-h-11"
            >
              <span className="h-1 overflow-hidden rounded-full bg-neutral-bg max-lg:hidden">
                <span ref={(el) => void (bars.current[i] = el)} className="block h-full origin-left rounded-full bg-primary" style={{ transform: 'scaleX(0)' }} />
              </span>
              <span className="flex gap-2.5">
                <Number n={i + 1} on={step === i} />
                <span className={cn('min-w-0', step !== i && 'text-muted-foreground')}><Rich>{s}</Rich></span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}
