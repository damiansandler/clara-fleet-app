/** Speech to text by the browser. Not all of them have it, and the ones that do may ask for the microphone. */
interface Recognition {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void
  onerror: () => void
  onend: () => void
  start: () => void
  stop: () => void
  abort: () => void
}

type Maker = new () => Recognition
const maker = (): Maker | undefined => {
  const w = window as unknown as { SpeechRecognition?: Maker; webkitSpeechRecognition?: Maker }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

export const voiceWorks = () => !!maker()

const LANGUAGES: Record<string, string> = { es: 'es-MX', en: 'en-US', 'pt-BR': 'pt-BR' }

export interface Listening {
  stop: () => void
}

/** `onEnd` says whether it could listen. */
export function listen(language: string, on: { onText: (text: string) => void; onEnd: (ok: boolean) => void }): Listening {
  const voice = new (maker()!)()
  let ended = false
  const end = (ok: boolean) => {
    if (ended) return
    ended = true
    on.onEnd(ok)
  }
  voice.lang = LANGUAGES[language] ?? language
  voice.interimResults = true
  voice.continuous = true
  voice.onresult = (e) => !ended && on.onText(Array.from(e.results, (r) => r[0].transcript).join(' ').replace(/\s+/g, ' ').trim())
  voice.onerror = () => end(false)
  voice.onend = () => end(true)
  try {
    voice.start()
  } catch {
    end(false)
  }
  return {
    stop: () => {
      // Ended first, so that words arriving later don't replace what is on the screen.
      end(true)
      voice.abort()
    },
  }
}
