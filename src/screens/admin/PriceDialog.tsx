import { type FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { Actions, Button, Dialog, Field, Select } from '@/components/ui'
import type { Site } from '@/data/types'
import { capital, money, number, parseNumber, word } from '@/lib/format'
import { fuelsFor } from '@/rules/fuels'
import { priceOn } from '@/rules/prices'
import { fuelsOf, upcoming } from '@/rules/stations'

/** Sets the negotiated price of a fuel. Without one, it adds a fuel the station didn't have. */
export function PriceDialog(props: { site: Site; fuel: string; open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const title = props.fuel ? t('station.priceOf', { fuel: word('fuel', props.fuel) }) : t('station.addFuel')
  return (
    <Dialog open={props.open} onClose={props.onClose} title={title}>
      <PriceForm {...props} />
    </Dialog>
  )
}

function PriceForm({ site, fuel, onClose }: { site: Site; fuel: string; onClose: () => void }) {
  const { t } = useTranslation()
  const { model, setPrice } = useApp()
  const today = model.closing.slice(0, 10)
  const missing = [...new Set([...model.data.sites.flatMap(fuelsOf), ...model.data.vehicles.flatMap((v) => fuelsFor(v.fuel))])].filter(
    (f) => f && !fuelsOf(site).includes(f),
  )
  const next = fuel ? upcoming(site, fuel, today) : null
  const now = fuel ? priceOn(site, fuel, today) : null
  // Renewing an expired price starts from the last one agreed.
  const last = next?.agreed ?? now?.agreed ?? site.prices.findLast((p) => p.fuel === fuel && p.agreed != null)?.agreed ?? null
  const [chosen, setChosen] = useState(fuel || (missing[0] ?? ''))
  const [text, setText] = useState(last == null ? '' : number(last, 2, 2))
  const [from, setFrom] = useState(next?.agreedFrom?.slice(0, 10) ?? today)
  const [to, setTo] = useState((next ? next.agreedTo?.slice(0, 10) : now?.agreedUntil) ?? '')
  const [tried, setTried] = useState(false)
  const value = parseNumber(text)
  const badFrom = !from || from < today
  const badTo = !!to && to < from
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!value || badFrom || badTo || !chosen) return setTried(true)
    setPrice(site.id, { fuel: chosen, agreed: value, from, to: to || null })
    onClose()
  }
  if (!chosen) return <p>{t('station.allFuels')}</p>
  return (
    <form noValidate onSubmit={submit} className="grid gap-4">
      {!fuel && (
        <Select id="price-fuel" label={t('fleet.fuel')} value={chosen} onChange={(e) => setChosen(e.target.value)}>
          {missing.map((f) => (
            <option key={f} value={f}>{capital(word('fuel', f))}</option>
          ))}
        </Select>
      )}
      <Field
        id="price-value"
        inputMode="decimal"
        autoComplete="off"
        maxLength={8}
        label={t('station.agreedPrice')}
        help={now?.list != null ? t('station.listNow', { price: money(now.list) }) : undefined}
        error={tried && !value ? t('limit.invalid') : undefined}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="price-from" type="date" label={t('period.from')} min={today} value={from} error={tried && badFrom ? t('station.badFrom') : undefined} onChange={(e) => setFrom(e.target.value)} />
        <Field id="price-to" type="date" label={t('station.toOptional')} min={from} value={to} error={tried && badTo ? t('station.badTo') : undefined} onChange={(e) => setTo(e.target.value)} />
      </div>
      <p className="text-subtle-foreground">{t('station.applies')}</p>
      <Actions>
        <Button variant="secondary" onClick={onClose}>{t('app.cancel')}</Button>
        <Button type="submit">{t('app.save')}</Button>
      </Actions>
    </form>
  )
}
