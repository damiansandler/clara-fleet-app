const PLACE = 'clara-fleet-place'

/** The last screen of the app, to come back to it from the help. It lasts as long as the tab. */
export const lastPlace = {
  read: () => {
    try {
      const path = sessionStorage.getItem(PLACE) ?? ''
      return /^(admin|conductor)(\/|\?|$)/.test(path) ? path : 'admin'
    } catch {
      return 'admin'
    }
  },
  save: (path: string) => {
    try {
      sessionStorage.setItem(PLACE, path)
    } catch {
      // Without storage it goes back to the Dashboard.
    }
  },
}
