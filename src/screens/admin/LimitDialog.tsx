import { type FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { Actions, Button, Dialog, Field, Select } from '@/components/ui'
import { money, moneyShort, number, parseNumber } from '@/lib/format'
import { inForceOn } from '@/rules/assignments'

/** Opens on one card or, without one, lets the Admin choose among those of the fleet. */
export function LimitDialog(props: { fleetId: string; cardId?: string; open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  return (
    <Dialog open={props.open} onClose={props.onClose} title={t('limit.title')}>
      <LimitForm {...props} />
    </Dialog>
  )
}

function LimitForm({ fleetId, cardId, onClose }: { fleetId: string; cardId?: string; onClose: () => void }) {
  const { t } = useTranslation()
  const { model, work, setLimit } = useApp()
  const cards = model.data.cards.filter((c) => c.fleetId === fleetId)
  const current = (id: string) => work.limits[id] ?? model.look.cards.get(id)?.limit ?? null
  const asText = (id: string) => {
    const limit = current(id)
    return limit == null ? '' : number(limit)
  }
  const [chosen, setChosen] = useState(cardId ?? cards[0]?.id ?? '')
  const [text, setText] = useState(asText(chosen))
  const [tried, setTried] = useState(false)
  const value = parseNumber(text)
  const limit = current(chosen)
  const today = model.closing.slice(0, 10)
  const names = (id: string) => [
    ...new Set(model.data.assignments.filter((a) => a.cardId === id && inForceOn(a, today)).map((a) => a.driverName)),
  ]

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!value) return setTried(true)
    setLimit(chosen, value)
    onClose()
  }
  return (
    <form noValidate onSubmit={submit} className="grid gap-4">
      <Select
        id="limit-card"
        label={t('limit.card')}
        value={chosen}
        onChange={(e) => {
          setChosen(e.target.value)
          setText(asText(e.target.value))
          setTried(false)
        }}
      >
        {cards.map((c) => {
          const l = current(c.id)
          return (
            <option key={c.id} value={c.id}>
              {[c.id, names(c.id).join(' / '), l == null ? t('limit.none') : moneyShort(l)].filter(Boolean).join(' · ')}
            </option>
          )
        })}
      </Select>
      <Field
        id="limit-value"
        inputMode="decimal"
        autoComplete="off"
        maxLength={12}
        label={t('limit.value')}
        help={t('limit.today', { amount: limit == null ? t('limit.none') : money(limit) })}
        error={tried && !value ? t('limit.invalid') : undefined}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <p className="text-subtle-foreground">{t('limit.applies')}</p>
      <Actions>
        <Button variant="secondary" onClick={onClose}>
          {t('app.cancel')}
        </Button>
        <Button type="submit">{t('app.save')}</Button>
      </Actions>
    </form>
  )
}
