import { MessageSquare, Mic, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { number, word } from '@/lib/format'
import { listen, type Listening, voiceWorks } from '@/lib/voice'
import { Alert, Button, LinkButton, Simulated } from './ui'

export type Channel = 'message' | 'voice'

/** The driver writes or says the request, and the app turns it into the form to confirm. */
export function Talk({ sample, onText }: {
  /** What the examples say, with the data in use */
  sample: { liters: number; station: string; odometer: number; /** Only if there is more than one to choose */ fuel?: string }
  onText: (text: string, channel: Channel) => void
}) {
  const { t, i18n } = useTranslation()
  const [channel, setChannel] = useState<Channel | null>(null)
  const [text, setText] = useState('')
  const [empty, setEmpty] = useState(false)
  const [hearing, setHearing] = useState(false)
  const [failed, setFailed] = useState(false)
  const session = useRef<Listening | null>(null)
  useEffect(() => () => session.current?.stop(), [])

  const open = (next: Channel) => {
    session.current?.stop()
    setChannel(channel === next ? null : next)
    setText('')
    setEmpty(false)
    setFailed(false)
  }
  const start = () => {
    setFailed(false)
    setText('')
    setHearing(true)
    session.current = listen(i18n.language, {
      onText: setText,
      onEnd: (ok) => {
        setHearing(false)
        if (!ok) setFailed(true)
      },
    })
  }
  const example = () => {
    session.current?.stop()
    setEmpty(false)
    setText(t(channel === 'voice' ? 'talk.sampleVoice' : 'talk.sampleMessage', {
      liters: number(sample.liters), station: sample.station,
      fuel: sample.fuel ? t('talk.ofFuel', { fuel: word('fuel', sample.fuel) }) : '', odometer: number(sample.odometer, 0),
    }))
  }
  const convert = () => {
    if (!text.trim() || !channel) return setEmpty(true)
    session.current?.stop()
    onText(text.trim(), channel)
  }
  return (
    <section className="grid gap-3 rounded-lg border px-4 py-3" aria-label={t('talk.title')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[13px] font-semibold">{t('talk.title')}</h2>
        <div className="flex gap-2">
          {([['message', MessageSquare, 'talk.write'], ['voice', Mic, 'talk.say']] as const).map(([id, Icon, name]) => (
            <button
              key={id}
              type="button"
              aria-expanded={channel === id}
              onClick={() => open(id)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border-strong bg-white px-3.5 text-[13px] font-semibold aria-expanded:border-foreground aria-expanded:bg-accent"
            >
              <Icon className="size-4" strokeWidth={1.75} aria-hidden />
              {t(name)}
            </button>
          ))}
        </div>
      </div>
      {channel && (
        <>
          {channel === 'voice' && (
            voiceWorks() ? (
              <Button variant="secondary" onClick={hearing ? () => session.current?.stop() : start}>
                {hearing ? <Square className="size-4" aria-hidden /> : <Mic className="size-4" aria-hidden />}
                {t(hearing ? 'talk.stop' : 'talk.start')}
              </Button>
            ) : (
              <p className="text-subtle-foreground">{t('talk.noVoice')}</p>
            )
          )}
          <p role="status" className="empty:hidden">{hearing ? t('talk.listening') : ''}</p>
          {failed && <Alert tone="warning"><p>{t('talk.cantHear')}</p></Alert>}
          {(channel === 'message' || text) && (
            <div className="grid gap-1.5">
              <label htmlFor="talk-text" className="text-[13px] font-semibold">{t(`talk.${channel}`)}</label>
              <textarea
                id="talk-text"
                rows={3}
                maxLength={300}
                value={text}
                placeholder={t('talk.placeholder', { station: sample.station })}
                aria-invalid={empty || undefined}
                onChange={(e) => {
                  setText(e.target.value)
                  setEmpty(false)
                }}
                className="w-full rounded-md border border-input bg-card px-3.5 py-2.5 text-base aria-invalid:border-destructive"
              />
            </div>
          )}
          {empty && <small className="text-[13px] text-destructive">{t('talk.empty')}</small>}
          <LinkButton className="justify-self-start" onClick={example}>{t(channel === 'voice' ? 'talk.voiceExample' : 'talk.example')}</LinkButton>
          <Button variant="secondary" onClick={convert}>{t('talk.convert')}</Button>
          <Simulated>{t(channel === 'voice' ? 'talk.voiceDemo' : 'talk.messageDemo')}</Simulated>
        </>
      )}
    </section>
  )
}
