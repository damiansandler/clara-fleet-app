import { Check, Send, Sparkles } from 'lucide-react'
import { type FormEvent, type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { type Answer, invoiceFits, type Question, type Resolution } from '@/closing/resolve'
import type { Suggestion } from '@/closing/suggest'
import { ReasonPicker, reasonText, useReason } from '@/components/ReasonPicker'
import { Named } from '@/components/Tip'
import { Badge, Button, LinkButton, Option, Simulated } from '@/components/ui'
import { VehicleSearch } from '@/components/VehicleSearch'
import type { Purchase } from '@/data/model'
import { dayHour, list, money, number, requestName } from '@/lib/format'
import { isCardBlockedAt } from '@/rules/decide'
import { BlockDialog } from './ChangeDialog'
import { driverName } from './Purchases'

const OTHER = 'other-vehicle'
const IN_USE = 'still-in-use'
const NONE = 'none-of-them'

/** The questions of one label: those already answered, and the next one to ask. */
export function Resolve({ purchase, questions }: { purchase: Purchase; questions: Question[] }) {
  const { settled, labels } = purchase
  const next = settled.open.find((q) => questions.includes(q))
  return (
    <>
      {settled.answers
        .filter((r) => questions.includes(r.question))
        .map((r) => (
          <Answered key={r.question} purchase={purchase} answer={r} />
        ))}
      {next === 'repeated-invoice' ? (
        <AskInvoice purchase={purchase} />
      ) : next === 'vehicle' && labels.suggestion ? (
        <Suggested purchase={purchase} suggestion={labels.suggestion} />
      ) : (
        next && <Ask key={next} purchase={purchase} question={next} />
      )}
    </>
  )
}

function Answered({ purchase, answer }: { purchase: Purchase; answer: Resolution }) {
  const { t } = useTranslation()
  const { model, work, reopen } = useApp()
  const { op, labels, settled } = purchase
  const plate = (id: string) => model.look.vehicles.get(id)?.plate ?? id
  const said = () => {
    if (answer.question === 'vehicle') return t('resolve.vehicle.done', { plate: plate(answer.vehicleId) })
    if (answer.question === 'repeated-invoice' && answer.choice === 'other') {
      const owner = labels.sharedWith.find((id) =>
        model.byId.get(id)?.settled.answers.some((r) => r.question === 'repeated-invoice' && r.choice === 'mine'),
      )
      return owner ? t('resolve.repeated-invoice.done-other', { id: owner }) : t('resolve.repeated-invoice.done-none')
    }
    const returned = answer.question === 'amount' && answer.choice === 'claim' && work.refunds.includes(op.id)
    return t(`resolve.${answer.question}.done-${returned ? 'returned' : answer.choice}`, {
      amount: money(Math.abs(settled.difference)),
      card: op.cardId,
      driver: driverName(model.data.assignments, op.request?.driverId ?? ''),
    })
  }
  // What the answer does, and what it doesn't: the documents are never touched.
  const effect = () => {
    if (answer.question !== 'vehicle') return ''
    const kept = !op.receipt ? '' : op.receipt.plate ? 'receiptKept' : 'receiptNoPlate'
    return [
      t('resolve.vehicle.goesTo', { plate: plate(answer.vehicleId) }),
      kept && t(`resolve.vehicle.${kept}`, { plate: op.receipt?.plate }),
      answer.stillInUse && t('resolve.vehicle.backInUse'),
    ].filter(Boolean).join(' ')
  }
  const more = effect()
  // What is in a file can't change behind it. The answer about an invoice is one for all the purchases that show it.
  const group = answer.question === 'repeated-invoice' ? [op.id, ...labels.sharedWith] : [op.id]
  const inFile = group.find((id) => model.byId.get(id)?.state === 'exported')
  return (
    <div className="grid gap-0.5 rounded-lg bg-muted px-4 py-3">
      <b className="font-semibold">{said()}</b>
      {more && <p>{more}</p>}
      <p className="text-[13px] text-subtle-foreground">
        {t('resolve.record', { reason: reasonText(t, answer.reason), who: t('bar.admin'), date: dayHour(answer.at) })}
      </p>
      {answer.question === 'card' && answer.choice === 'wrong' && <OfferBlock cardId={op.cardId} />}
      {inFile ? (
        <p className="text-[13px] text-subtle-foreground">{t('exports.locked', { id: requestName(inFile) })}</p>
      ) : (
        <LinkButton className="justify-self-start" onClick={() => reopen(op.id, answer.question)}>
          {t('resolve.undo')}
        </LinkButton>
      )}
    </div>
  )
}

/** The card was used by somebody who shouldn't: the same action as in its own page. */
function OfferBlock({ cardId }: { cardId: string }) {
  const { t } = useTranslation()
  const { model } = useApp()
  const [open, setOpen] = useState(false)
  const card = model.look.cards.get(cardId)
  if (!card) return null
  if (isCardBlockedAt(card, model.closing)) return <p className="font-medium">{t('resolve.card.blocked', { card: cardId })}</p>
  return (
    <div className="my-1 grid justify-items-start gap-1.5">
      <p>{t('resolve.card.offer', { card: cardId })}</p>
      <Button variant="secondary" size="small" onClick={() => setOpen(true)}>{t('change.block')}</Button>
      <BlockDialog cardId={cardId} blocked={false} open={open} onClose={() => setOpen(false)} />
    </div>
  )
}

const REASONS: Record<string, string[]> = {
  vehicle: ['driver-confirmed', 'trip-log', 'data-error'],
  [`vehicle:${IN_USE}`]: ['data-error', 'driver-confirmed'],
  'repeated-invoice:mine': ['same-amount', 'station-confirmed'],
  'repeated-invoice:other': ['other-amount', 'station-confirmed'],
  'amount:claim': ['station-mistake', 'driver-confirmed'],
  'amount:accept': ['not-billed', 'small'],
  'shop:company': ['policy', 'trip-need'],
  'shop:driver': ['policy', 'personal'],
  'card:once': ['lent', 'called'],
  'card:assign': ['will-use', 'called'],
  'card:wrong': ['no-permission', 'called'],
}

/** The most likely vehicle, with its reason. Nothing changes until the Admin accepts it. */
function Suggested({ purchase, suggestion: s }: { purchase: Purchase; suggestion: Suggestion }) {
  const { t } = useTranslation()
  const { model, work, resolve, askDriver } = useApp()
  const [manual, setManual] = useState(false)
  const { op } = purchase
  const plate = (id: string) => model.look.vehicles.get(id)?.plate ?? id
  const asked = work.driverAsks.includes(op.id)
  if (manual) {
    return (
      <>
        <Ask purchase={purchase} question="vehicle" />
        <LinkButton className="justify-self-start" onClick={() => setManual(false)}>{t('suggest.back')}</LinkButton>
      </>
    )
  }
  const why = () => {
    if (s.why === 'gps') return t('suggest.gps', { meters: number(s.meters!), count: s.minutes!, n: number(s.minutes!) })
    if (s.why === 'ruled-out') {
      return s.others!.map((o) => t(`suggest.not-${o.why}`, { plate: plate(o.vehicleId), driver: o.driverName })).join(' ')
    }
    return [
      t('suggest.history', { count: s.uses!, n: number(s.uses!), card: op.cardId }),
      s.elsewhere && t('suggest.elsewhere', { driver: s.elsewhere.driverName, card: s.elsewhere.cardId, id: s.elsewhere.purchaseId }),
      t('suggest.notSure'),
    ].filter(Boolean).join(' ')
  }
  return (
    <div className="mt-1 grid gap-3 rounded-lg border border-border-strong p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-semibold"><Named name={t('suggest.title', { plate: plate(s.vehicleId), driver: s.driverName })} tip="suggested" /></h3>
        <Badge tone={s.level === 'high' ? 'info' : 'warning'} icon={Sparkles}>{t(`suggest.${s.level}`)}</Badge>
      </div>
      <p>{why()}</p>
      <p className="text-[13px] text-subtle-foreground">{t('suggest.inference')}</p>
      {asked && (
        <div role="status" className="grid gap-2">
          <p className="flex items-center gap-1 text-[13px] font-semibold text-success">
            <Check className="size-4 shrink-0" aria-hidden />
            {t('suggest.asked', { driver: s.driverName })}
          </p>
          <Simulated>{t('suggest.simulated')}</Simulated>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => resolve(op.id, { question: 'vehicle', vehicleId: s.vehicleId }, { code: 'suggested' })}>
          {t('suggest.accept')}
        </Button>
        {!asked && (
          <Button variant="secondary" onClick={() => askDriver(op.id)}>
            <Send className="size-4" strokeWidth={1.5} aria-hidden />
            {t('suggest.ask')}
          </Button>
        )}
      </div>
      <LinkButton className="justify-self-start" onClick={() => setManual(true)}>{t('suggest.other')}</LinkButton>
    </div>
  )
}

/** The frame of every question: what is asked, the reason and the button. */
function QuestionForm(props: { title: string; onSubmit: (e: FormEvent) => void; error?: string; choices: ReactNode; children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <form noValidate onSubmit={props.onSubmit} className="mt-1 grid gap-3 rounded-lg border border-border-strong p-4">
      <fieldset className="grid gap-2">
        <legend className="mb-2 font-semibold">{props.title}</legend>
        {props.choices}
        {props.error && <small className="text-[13px] text-destructive">{props.error}</small>}
      </fieldset>
      {props.children}
      <Button type="submit" className="justify-self-start">
        {t('resolve.save')}
      </Button>
    </form>
  )
}

/** The purchases that show the same invoice, side by side. One answer settles all of them. */
function AskInvoice({ purchase }: { purchase: Purchase }) {
  const { t } = useTranslation()
  const { model, resolveInvoice } = useApp()
  const [chosen, setChosen] = useState('')
  const [tried, setTried] = useState(false)
  const reason = useReason()
  const group = [purchase.op.id, ...purchase.labels.sharedWith].flatMap((id) => model.byId.get(id) ?? [])
    .sort((a, b) => Date.parse(a.op.at) - Date.parse(b.op.at))
  const invoice = group.find((p) => p.op.invoice)?.op.invoice
  // If more than one has that amount, the app can't tell them apart.
  const fitting = group.filter((p) => invoiceFits(p, model.byId))
  const suggested = fitting.length === 1 ? fitting[0].op.id : ''
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!chosen) return setTried(true)
    const why = reason.read()
    if (why) resolveInvoice(purchase.op.id, chosen === NONE ? null : chosen, why)
  }
  const pick = (id: string) => {
    if ((id === NONE) !== (chosen === NONE)) reason.setCode('')
    setChosen(id)
  }
  return (
    <QuestionForm
      title={t('resolve.repeated-invoice.question', { count: group.length, n: number(group.length) })}
      onSubmit={submit}
      error={tried && !chosen ? t('resolve.need') : undefined}
      choices={
        <>
          <p className="text-subtle-foreground">
            {[invoice && t('resolve.repeated-invoice.amount', { amount: money(invoice.amount) }), t('resolve.repeated-invoice.once')].filter(Boolean).join(' ')}
          </p>
          {group.map((p) => (
            <Option key={p.op.id} name="resolve-invoice" value={p.op.id} checked={chosen === p.op.id} onChange={() => pick(p.op.id)}>
              <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <b className="font-semibold">
                  {p.op.id}
                  {p.op.id === purchase.op.id ? <span className="font-normal text-subtle-foreground"> · {t('resolve.repeated-invoice.this')}</span> : null}
                </b>
                <b className="font-semibold tabular-nums">{money(p.amount)}</b>
              </span>
              <span className="block text-[13px] text-subtle-foreground tabular-nums">
                {[model.look.sites.get(p.op.siteId)?.name ?? p.op.siteId, dayHour(p.op.at)].join(' · ')}
              </span>
              {p.op.id === suggested && (
                <span className="mt-1.5 block"><Badge tone="info" icon={Sparkles}>{t('resolve.repeated-invoice.suggested')}</Badge></span>
              )}
            </Option>
          ))}
          <Option name="resolve-invoice" value={NONE} checked={chosen === NONE} onChange={() => pick(NONE)}>
            <b className="block font-semibold">{t('resolve.repeated-invoice.none')}</b>
            <span className="block text-[13px] text-subtle-foreground">{t('resolve.repeated-invoice.noneNote')}</span>
          </Option>
        </>
      }
    >
      {chosen && <ReasonPicker id="resolve-invoice-why" options={REASONS[`repeated-invoice:${chosen === NONE ? 'other' : 'mine'}`]} reason={reason} />}
    </QuestionForm>
  )
}

interface Choice {
  value: string
  name: string
  note?: string
}

function useChoices(purchase: Purchase, question: Question): Choice[] {
  const { t } = useTranslation()
  const { model } = useApp()
  const { labels, op, settled } = purchase
  const plate = (id: string) => model.look.vehicles.get(id)?.plate ?? id
  const text = (key: string, values?: object) => t(`resolve.${question}.${key}`, { ...values })

  if (question === 'vehicle') {
    const known = labels.vehicleId
    const about = known ? [model.look.vehicles.get(known)?.model, plate(known)].filter(Boolean).join(' · ') : ''
    return [
      ...(known
        ? [{ value: known, name: text('this'), note: about }]
        : labels.candidates.map((c) => ({
            value: c.vehicleId,
            name: text('suggested', { plate: plate(c.vehicleId) }),
            note: text('suggestedNote', { driver: c.driverName }),
          }))),
      ...(known && labels.vehicleReasons.includes('retired') ? [{ value: IN_USE, name: text('inUse'), note: text('inUseNote') }] : []),
      { value: OTHER, name: text('other'), note: text('otherNote') },
    ]
  }
  if (question === 'card') {
    const values = { driver: driverName(model.data.assignments, op.request?.driverId ?? ''), card: op.cardId }
    return (['once', 'assign', 'wrong'] as const).map((value) => ({ value, name: text(value), note: text(`${value}Note`, values) }))
  }
  if (question === 'amount') {
    const amount = money(Math.abs(settled.difference))
    return (['claim', 'accept'] as const).map((value) => ({ value, name: text(value), note: text(`${value}Note`, { amount }) }))
  }
  const amount = money(labels.shopAmount)
  return (['company', 'driver'] as const).map((value) => ({ value, name: text(value), note: text(`${value}Note`, { amount }) }))
}

function Ask({ purchase, question }: { purchase: Purchase; question: Exclude<Question, 'repeated-invoice'> }) {
  const { t } = useTranslation()
  const { model, resolve } = useApp()
  const { op, settled, labels } = purchase
  const choices = useChoices(purchase, question)
  // If the receipt names another vehicle, that's the first one to look at.
  const onReceipt = model.data.vehicles.find((v) => v.plate === op.receipt?.plate && v.id !== labels.vehicleId)
  const [chosen, setChosen] = useState('')
  const [other, setOther] = useState(onReceipt?.id ?? '')
  const [tried, setTried] = useState(false)
  const reason = useReason()
  const id = `resolve-${question}`
  const reasons = REASONS[`${question}:${chosen}`] ?? REASONS[question] ?? []

  const pick = (value: string) => {
    // The offered reasons depend on the answer.
    if (question !== 'vehicle' || (value === IN_USE) !== (chosen === IN_USE)) reason.setCode('')
    setChosen(value)
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const stillInUse = chosen === IN_USE
    const vehicleId = chosen === OTHER ? other : stillInUse ? labels.vehicleId : chosen
    if (!vehicleId) return setTried(true)
    const why = reason.read()
    if (!why) return
    const answer = (question === 'vehicle' ? { question, vehicleId, ...(stillInUse && { stillInUse }) } : { question, choice: chosen }) as Answer
    resolve(op.id, answer, why)
  }

  return (
    <QuestionForm
      title={t(`resolve.${question}.question`, { amount: money(Math.abs(settled.difference)), names: list(labels.card?.owners ?? []) })}
      onSubmit={submit}
      error={tried && !chosen ? t('resolve.need') : undefined}
      choices={choices.map((c) => (
        <Option key={c.value} name={id} value={c.value} checked={chosen === c.value} onChange={() => pick(c.value)}>
          <b className="block font-semibold">{c.name}</b>
          {c.note && <span className="block text-[13px] text-subtle-foreground">{c.note}</span>}
        </Option>
      ))}
    >
      {chosen === OTHER && (
        <VehicleSearch
          id={`${id}-other`}
          fleetId={op.fleetId}
          value={other}
          except={choices.map((c) => c.value)}
          error={tried && !other ? t('resolve.needVehicle') : undefined}
          onChange={setOther}
        />
      )}
      {chosen && <ReasonPicker id={`${id}-why`} options={reasons} reason={reason} />}
    </QuestionForm>
  )
}
