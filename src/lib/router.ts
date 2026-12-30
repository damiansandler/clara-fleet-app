import { useSyncExternalStore } from 'react'

/** The address lives after the #, so the app works from any folder and any server. */
const read = () => window.location.hash.replace(/^#\/?/, '')

function subscribe(listener: () => void) {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

const decode = (part: string) => {
  try {
    return decodeURIComponent(part)
  } catch {
    return part
  }
}

export function useRoute() {
  const hash = useSyncExternalStore(subscribe, read)
  const [path, search = ''] = hash.split('?')
  return { parts: path.split('/').filter(Boolean).map(decode), query: new URLSearchParams(search) }
}

export const go = (path: string) => {
  window.location.hash = `/${path}`
}
export const href = (path: string) => `#/${path}`
/** The same, without adding a step to the browser's history: for filters and searches. */
export const replace = (path: string) => window.location.replace(`#/${path}`)

/** A link that knows where to come back to. */
export const withReturn = (path: string) =>
  `${path}${path.includes('?') ? '&' : '?'}${new URLSearchParams({ volver: read() })}`

/** Where to come back to, if the link said it. Only screens of the app. */
export const returnPath = (query: URLSearchParams) => {
  const path = query.get('volver')
  return path && /^admin(\/|\?|$)/.test(path) ? path : null
}
