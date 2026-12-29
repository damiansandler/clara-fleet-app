interface Downloads {
  save(file: { filename: string; data: string }): Promise<unknown>
}
/** Inside claude.ai the page can't download by itself: it asks the page that holds it. */
type Host = { use(name: 'downloads'): Promise<Downloads | null> }

const WAIT = 8000

/** Offers a text file to whoever is using the app. False if it couldn't, so the screen can offer another way. */
export async function saveFile(filename: string, text: string): Promise<boolean> {
  // The mark at the start makes spreadsheets read the accents correctly.
  const data = `\uFEFF${text}`
  const host = (window as { claude?: Host }).claude
  if (host?.use) {
    try {
      // Where nobody answers, it can take a minute to say no.
      const downloads = await Promise.race([host.use('downloads'), new Promise<null>((r) => setTimeout(r, WAIT, null))])
      if (!downloads) return false
      await downloads.save({ filename, data })
      return true
    } catch {
      return false
    }
  }
  if (window.self !== window.top) return false
  const url = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: filename })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}
