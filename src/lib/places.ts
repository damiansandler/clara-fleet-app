import { useEffect, useState } from 'react'

/**
 * Coming back to a screen leaves it as it was: at the same height, in the same section and with the same rows open.
 * A step forward (the menu, a link) always starts at the top.
 */
interface Place {
  y: number
  /** The section the click came from, and how far from the top of the window it was */
  section: string
  top: number
}

const here = () => window.location.hash
const places = new Map<string, Place>()
const kept = new Map<string, unknown>()
let goingBack = false
let returning = false

export const isReturning = () => returning

/** The next screen is one that was left before. */
export const goBack = () => {
  goingBack = true
}

if (typeof window !== 'undefined') {
  // Whatever opens another screen starts with a click, also from the keyboard.
  document.addEventListener(
    'click',
    (e) => {
      const section = (e.target as Element | null)?.closest?.<HTMLElement>('[data-keep]')
      places.set(here(), { y: window.scrollY, section: section?.id ?? '', top: section?.getBoundingClientRect().top ?? 0 })
    },
    true,
  )
  // Only a step of the history that was already visited has a state: it's the browser's back button.
  const mark = () => {
    try {
      if (!window.history.state) window.history.replaceState({ seen: true }, '')
    } catch {
      // Without it, only the back links of the app return to the same height.
    }
  }
  mark()
  window.addEventListener('hashchange', () => {
    returning = goingBack || !!window.history.state
    goingBack = false
    mark()
  })
}

/** Puts the window where it was. A section that moved, because something appeared above it, is followed. */
export function restorePlace(): boolean {
  const place = returning ? places.get(here()) : undefined
  if (!place) return false
  const section = place.section ? document.getElementById(place.section) : null
  window.scrollTo(0, section ? window.scrollY + section.getBoundingClientRect().top - place.top : place.y)
  return true
}

/** A state of the screen, such as how many rows are open, that is still there when coming back. */
export function useKept<T>(name: string, initial: T) {
  const [key] = useState(() => `${here()} ${name}`)
  const [value, setValue] = useState<T>(() => (returning && kept.has(key) ? (kept.get(key) as T) : initial))
  useEffect(() => {
    kept.set(key, value)
  }, [key, value])
  return [value, setValue] as const
}
