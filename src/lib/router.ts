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
