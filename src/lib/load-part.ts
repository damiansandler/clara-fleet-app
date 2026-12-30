const KEY = 'clara-fleet:reloaded'
/** If it fails again this soon, reloading isn't the answer */
const SOON = 60_000

/**
 * Loads a part of the app that is downloaded apart. If a new version was published with this tab open, the old file is gone:
 * the page is reloaded once, at the same address. Without a connection it fails, as before, instead of leaving a blank page.
 */
export async function loadPart<T>(load: () => Promise<T>): Promise<T> {
  try {
    return await load()
  } catch (error) {
    if (Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < SOON) throw error
    const page = await fetch(window.location.pathname, { cache: 'no-store' }).catch(() => null)
    if (!page?.ok) throw error
    sessionStorage.setItem(KEY, String(Date.now()))
    window.location.reload()
    return new Promise<T>(() => {})
  }
}
