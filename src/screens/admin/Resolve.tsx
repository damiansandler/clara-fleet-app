import { type FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { type Answer, invoiceFits, invoiceTakenBy, type Question, type Resolution } from '@/closing/resolve'
import { ReasonPicker, reasonText, useReason } from '@/components/ReasonPicker'
import { Button, LinkButton, Option, Select } from '@/components/ui'
import type { Purchase } from '@/data/model'
import { dayHour, money } from '@/lib/format'

const OTHER = 'other-vehicle'

/** The questions of one label: those already answered, and the next one to ask. */
export function Resolve({ purchase, questions }: { purchase: Purchase; questions: Question[] }) {
  const { settled } = purchase
  const next = settled.open.find((q) => questions.includes(q))
  return (
    <>
      {settled.answers
        .filter((r) => questions.includes(r.question))
        .map((r) => (
          <Answered key={r.question} purchase={purchase} answer={r} />
        ))}
      {next && <Ask key={next} purchase={purchase} question={next} />}
    </>
  )
}

function Answered({ purchase, answer }: { purchase: Purchase; answer: Resolution }) {
  const { t } = useTranslation()
  const { model, reopen } = useApp()
  const said =
    answer.question === 'vehicle'
      ? t('resolve.vehicle.done', { plate: model.look.vehicles.get(answer.vehicleId)?.plate ?? answer.vehicleId })
      : t(`resolve.${answer.question}.done-${answer.choice}`, { amount: money(Math.abs(purchase.settled.difference)) })
  return (
    <div className="grid gap-0.5 rounded-lg bg-muted px-4 py-3">
      <b className="font-semibold">{said}</b>
      <p className="text-[13px] text-subtle-foreground">
        {t('resolve.record', { reason: reasonText(t, answer.reason), who: t('bar.admin'), date: dayHour(answer.at) })}
      </p>
      <LinkButton className="justify-self-start" onClick={() => reopen(purchase.op.id, answer.question)}>
        {t('resolve.undo')}
      </LinkButton>
    </div>
  )
}

const REASONS: Record<string, string[]> = {
  vehicle: ['driver-confirmed', 'trip-log', 'data-error'],
  'repeated-invoice:mine': ['same-amount', 'station-confirmed'],
  'repeated-invoice:other': ['other-amount', 'station-confirmed'],
  'amount:claim': ['station-mistake', 'driver-confirmed'],
  'amount:accept': ['not-billed', 'small'],
  'shop:company': ['policy', 'trip-need'],
  'shop:driver': ['policy', 'personal'],
}

interface Choice {
  value: string
  name: string
  note?: string
  off?: boolean
}

function useChoices(purchase: Purchase, question: Question): Choice[] {
  const { t } = useTranslation()
  const { model, work } = useApp()
  const { labels } = purchase
  const plate = (id: string) => model.look.vehicles.get(id)?.plate ?? id
  const text = (key: string, values?: object) => t(`resolve.${question}.${key}`, { ...values })

  if (question === 'vehicle') {
    const known = labels.vehicleId
    return [
      ...(known
        ? [{ value: known, name: text('this'), note: [model.look.vehicles.get(known)?.model, plate(known)].filter(Boolean).join(' · ') }]
        : labels.candidates.map((c) => ({
            value: c.vehicleId,
            name: text('suggested', { plate: plate(c.vehicleId) }),
            note: text('suggestedNote', { driver: c.driverName }),
          }))),
      { value: OTHER, name: text('other') },
    ]
  }
  if (question === 'repeated-invoice') {
    const taken = invoiceTakenBy(labels, work.resolutions)
    return [
      { value: 'mine', name: text('mine'), note: taken ? text('taken', { id: taken }) : undefined, off: !!taken },
      { value: 'other', name: text('other'), note: text('otherNote') },
    ]
  }
  if (question === 'amount') {
    return (['claim', 'accept'] as const).map((value) => ({ value, name: text(value), note: text(`${value}Note`) }))
  }
  const amount = money(labels.shopAmount)
  return (['company', 'driver'] as const).map((value) => ({ value, name: text(value), note: text(`${value}Note`, { amount }) }))
}

function Ask({ purchase, question }: { purchase: Purchase; question: Question }) {
  const { t } = useTranslation()
  const { model, resolve } = useApp()
  const { op, settled } = purchase
  const choices = useChoices(purchase, question)
  // If the receipt names another vehicle, that's the first one to look at.
  const onReceipt = model.data.vehicles.find((v) => v.plate === op.receipt?.plate && v.id !== purchase.labels.vehicleId)
  const [chosen, setChosen] = useState('')
  const [other, setOther] = useState(onReceipt?.id ?? '')
  const [tried, setTried] = useState(false)
  const reason = useReason()
  const id = `resolve-${question}`
  const reasons = REASONS[question === 'vehicle' ? question : `${question}:${chosen}`] ?? []
  const fits = question === 'repeated-invoice' ? invoiceFits(purchase, model.byId) : null

  const pick = (value: string) => {
    setChosen(value)
    // The offered reasons depend on the answer.
    if (question !== 'vehicle') reason.setCode('')
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const vehicleId = chosen === OTHER ? other : chosen
    if (!vehicleId) return setTried(true)
    const why = reason.read()
    if (!why) return
    const answer = (question === 'vehicle' ? { question, vehicleId } : { question, choice: chosen }) as Answer
    resolve(op.id, answer, why)
  }
  const vehicles = [...model.data.vehicles].sort(
    (a, b) => Number(b.fleetId === op.fleetId) - Number(a.fleetId === op.fleetId) || a.plate.localeCompare(b.plate),
  )

  return (
    <form noValidate onSubmit={submit} className="mt-1 grid gap-3 rounded-lg border border-border-strong p-4">
      <fieldset className="grid gap-2">
        <legend className="mb-2 font-semibold">
          {t(`resolve.${question}.question`, { amount: money(Math.abs(settled.difference)) })}
        </legend>
        {fits != null && (
          <p className="text-subtle-foreground">{t(fits ? 'resolve.repeated-invoice.fits' : 'resolve.repeated-invoice.doesNotFit')}</p>
        )}
        {choices.map((c) => (
          <Option
            key={c.value}
            name={id}
            value={c.value}
            checked={chosen === c.value}
            disabled={c.off}
            className={c.off ? 'cursor-default bg-muted text-subtle-foreground hover:border-border-strong' : undefined}
            onChange={() => pick(c.value)}
          >
            <b className="block font-semibold">{c.name}</b>
            {c.note && <span className="block text-[13px] text-subtle-foreground">{c.note}</span>}
          </Option>
        ))}
        {tried && !chosen && <small className="text-[13px] text-destructive">{t('resolve.need')}</small>}
      </fieldset>
      {chosen === OTHER && (
        <div className="grid gap-1.5">
          <Select
            id={`${id}-other`}
            label={t('resolve.vehicle.pick')}
            value={other}
            aria-invalid={(tried && !other) || undefined}
            onChange={(e) => setOther(e.target.value)}
          >
            <option value="">{t('resolve.vehicle.pickNone')}</option>
            {vehicles
              .filter((v) => !choices.some((c) => c.value === v.id))
              .map((v) => (
                <option key={v.id} value={v.id}>
                  {[v.plate, v.model].filter(Boolean).join(' · ')}
                </option>
              ))}
          </Select>
          {tried && !other && <small className="text-[13px] text-destructive">{t('resolve.needVehicle')}</small>}
        </div>
      )}
      {chosen && <ReasonPicker id={`${id}-why`} options={reasons} reason={reason} />}
      <Button type="submit" className="justify-self-start">
        {t('resolve.save')}
      </Button>
    </form>
  )
}
