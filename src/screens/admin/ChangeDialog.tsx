import { type FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { ReasonPicker, reasonText, useReason } from '@/components/ReasonPicker'
import { Actions, Button, Dialog, Field } from '@/components/ui'
import { dayHour } from '@/lib/format'
import type { Reason } from '@/rules/exception'

/** Changes the state of a vehicle or a card, always with a reason. */
function ChangeForm(props: {
  text: string
  options: string[]
  /** Asks since when, up to the last day of the data */
  date?: string
  confirm: string
  onConfirm: (reason: Reason, day: string) => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const { model } = useApp()
  const today = model.closing.slice(0, 10)
  const [day, setDay] = useState(today)
  const reason = useReason()
  const bad = !day || day > today
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const why = reason.read()
    if (!why || bad) return
    props.onConfirm(why, day)
    props.onClose()
  }
  return (
    <form noValidate onSubmit={submit} className="grid gap-4">
      <p className="text-subtle-foreground">{props.text}</p>
      {props.date && (
        <Field id="change-day" type="date" label={props.date} max={today} value={day} error={bad ? t('change.badDay') : undefined} onChange={(e) => setDay(e.target.value)} />
      )}
      <ReasonPicker id="change-why" options={props.options} reason={reason} />
      <Actions>
        <Button variant="secondary" onClick={props.onClose}>{t('app.cancel')}</Button>
        <Button type="submit">{props.confirm}</Button>
      </Actions>
    </form>
  )
}

export function RetireDialog({ vehicleId, retired, open, onClose }: { vehicleId: string; retired: boolean; open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const { model, setRetired } = useApp()
  const what = retired ? 'activate' : 'retire'
  const plate = model.look.vehicles.get(vehicleId)?.plate ?? vehicleId
  return (
    <Dialog open={open} onClose={onClose} title={t(`change.${what}Title`, { plate })}>
      <ChangeForm
        text={t(`change.${what}Text`)}
        options={retired ? ['back-in-use', 'data-error'] : ['sold', 'no-repair', 'not-used']}
        date={retired ? undefined : t('change.since')}
        confirm={t(`change.${what}`)}
        onConfirm={(reason, day) => setRetired(vehicleId, retired ? null : day, reason)}
        onClose={onClose}
      />
    </Dialog>
  )
}

export function BlockDialog({ cardId, blocked, open, onClose }: { cardId: string; blocked: boolean; open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const { setCardBlocked } = useApp()
  const what = blocked ? 'unblock' : 'block'
  return (
    <Dialog open={open} onClose={onClose} title={t(`change.${what}Title`, { card: cardId })}>
      <ChangeForm
        text={t(`change.${what}Text`)}
        options={blocked ? ['card-found', 'data-error'] : ['no-permission', 'card-lost', 'not-used']}
        confirm={t(`change.${what}`)}
        onConfirm={(reason) => setCardBlocked(cardId, !blocked, reason)}
        onClose={onClose}
      />
    </Dialog>
  )
}

/** Who made the change, when and why. */
export function ChangedBy({ change }: { change: { reason: Reason; at: string } | undefined }) {
  const { t } = useTranslation()
  if (!change) return null
  return (
    <p className="text-[13px] text-subtle-foreground">
      {t('change.record', { reason: reasonText(t, change.reason), who: t('bar.admin'), date: dayHour(change.at) })}
    </p>
  )
}
