import { Check, Minus, Sparkles, TriangleAlert } from 'lucide-react'
import { type FormEvent, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { Named } from '@/components/Tip'
import { Actions, Badge, Button, Card, Dialog, Field, InfoTip, LinkButton, linkStyle, Option, Plate, Select } from '@/components/ui'
import { cn } from '@/lib/cn'
import { day, dayHour, number, parseNumber, percent } from '@/lib/format'
import { href, withReturn } from '@/lib/router'
import { yardVehicles } from '@/metrics/spending'
import { allTanks, isNote, type Tank, tankMoves, type Unmeasured } from '@/metrics/tanks'
import { SectionTitle } from './Kind'
import { Layout } from './Layout'
import { TankCount } from './TankCount'

type AnyTank = Tank | Unmeasured
const FIRST = 8

/** The company's own tanks: what there should be, what was measured, and a way to write down what is missing. */
export function Tanks() {
  const { t } = useTranslation()
  const { model } = useApp()
  const all = useMemo(() => allTanks(model.data), [model.data])
  const [saved, setSaved] = useState(false)
  return (
    <Layout section="tanks">
      <div>
        <SectionTitle of="tanks" />
        <p className="text-subtle-foreground">{t('tanks.intro')}</p>
      </div>
      <p role="status" className="flex items-center gap-1.5 text-success empty:hidden">
        {saved && <><Check className="size-4" aria-hidden />{t('tanks.saved')}</>}
      </p>
      {all.length === 0 ? (
        <p>{t('tanks.none')}</p>
      ) : (
        <>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {all.map((x) => <TankCard key={x.siteId} tank={x} onSaved={() => setSaved(true)} />)}
          </div>
          <Moves tanks={all} />
        </>
      )}
    </Layout>
  )
}

function TankCard({ tank, onSaved }: { tank: AnyTank; onSaved: () => void }) {
  const { t } = useTranslation()
  const { model } = useApp()
  const [adding, setAdding] = useState<'move' | 'reading' | null>(null)
  const share = tank.capacity ? Math.min(1, Math.max(0, tank.current / tank.capacity)) : null
  const fleet = model.data.fleets.find((f) => f.id === tank.fleetId)?.name
  const close = () => setAdding(null)
  const done = () => {
    close()
    onSaved()
  }
  return (
    <Card className="grid gap-4 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2>{tank.name}</h2>
          <p className="text-subtle-foreground">{[tank.city, fleet].filter(Boolean).join(' · ')}</p>
        </div>
        {tank.measured == null ? (
          <Badge tone="neutral" icon={Minus}>{t('tanks.unmeasured')}</Badge>
        ) : tank.problem ? (
          <span className="flex items-center gap-0.5">
            <Badge tone="warning" icon={TriangleAlert}>
              {t(tank.missing > 0 ? 'tanks.missing' : 'tanks.extra', { n: number(Math.abs(tank.missing)) })}
            </Badge>
            <InfoTip what={t('tanks.whyTitle')}>{t('tanks.why')}</InfoTip>
          </span>
        ) : (
          <Badge tone="success" icon={Check}>{t('tanks.match')}</Badge>
        )}
      </div>
      <div className="grid gap-1.5 tabular-nums">
        <span className="text-[13px] font-medium text-muted-foreground"><Named name={t('tanks.now')} tip="tankNow" /></span>
        <span className="text-2xl font-bold">{t('units.liters', { n: number(tank.current) })}</span>
        {share != null && (
          <>
            <div role="img" aria-label={t('tanks.level', { share: percent(share) })} className="h-2.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-[#007c80]" style={{ width: `${share * 100}%` }} />
            </div>
            <span className="text-[13px] text-subtle-foreground">{t('tanks.capacity', { share: percent(share), n: number(tank.capacity!) })}</span>
          </>
        )}
        <span className="text-[13px] text-subtle-foreground">{t(tank.measured == null ? 'tanks.nowUnmeasured' : 'tanks.nowText')}</span>
      </div>
      <TankCount tank={tank} unnamed />
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="small" onClick={() => setAdding('move')}>{t('tanks.addMove')}</Button>
        <Button variant="secondary" size="small" onClick={() => setAdding('reading')}>{t('tanks.addReading')}</Button>
      </div>
      <Dialog open={adding === 'move'} onClose={close} title={`${t('tanks.addMove')} · ${tank.city || tank.name}`}>
        <MoveForm tank={tank} onClose={close} onSaved={done} />
      </Dialog>
      <Dialog open={adding === 'reading'} onClose={close} title={`${t('tanks.addReading')} · ${tank.city || tank.name}`}>
        <ReadingForm tank={tank} onClose={close} onSaved={done} />
      </Dialog>
    </Card>
  )
}

interface FormProps {
  tank: AnyTank
  onClose: () => void
  onSaved: () => void
}

function MoveForm({ tank, onClose, onSaved }: FormProps) {
  const { t } = useTranslation()
  const { model, addTankNote } = useApp()
  const [out, setOut] = useState(true)
  const [now, setNow] = useState(true)
  // Up to the measurement: a later one has to be "now"
  const last = (tank.readingAt ?? model.closing).slice(0, 10)
  const [date, setDate] = useState(last)
  const [vehicleId, setVehicleId] = useState('')
  const [text, setText] = useState('')
  const [tried, setTried] = useState(false)
  const yard = yardVehicles(model.data)
  // First the ones that only use the tank, which are the usual ones.
  const vehicles = model.data.vehicles
    .filter((v) => v.fleetId === tank.fleetId)
    .sort((a, b) => Number(yard.has(b.id)) - Number(yard.has(a.id)) || a.plate.localeCompare(b.plate))
  const liters = parseNumber(text)
  const room = tank.capacity == null ? Infinity : tank.capacity - (now ? tank.current : 0)
  const error = {
    date: !now && (!date || date > last || date < model.period.from) ? t('tanks.badDate') : '',
    vehicle: out && !vehicleId ? t('tanks.badVehicle') : '',
    liters: !liters
      ? t('tanks.badLiters')
      : out && now && liters > tank.current
        ? t('tanks.tooLow', { n: number(tank.current) })
        : !out && liters > room ? t('tanks.tooMuch', { n: number(tank.capacity!) }) : '',
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (error.date || error.vehicle || error.liters) return setTried(true)
    // The first moment of that day, so it goes before a measurement of the same day.
    const at = now ? model.closing : `${date}T00:00:00${model.closing.slice(19)}`
    addTankNote({ siteId: tank.siteId, kind: out ? 'tank_dispense' : 'tank_receipt', at, liters: liters!, vehicleId: out ? vehicleId : '', now })
    onSaved()
  }
  const choice = (name: string, checked: boolean, onChange: () => void, title: string, note: string) => (
    <Option name={name} checked={checked} onChange={onChange}>
      <span className="block font-semibold">{title}</span>
      <span className="text-[13px] text-subtle-foreground">{note}</span>
    </Option>
  )
  return (
    <form noValidate onSubmit={submit} className="grid gap-4">
      <fieldset className="grid gap-2">
        <legend className="mb-1.5 text-[13px] font-semibold">{t('tanks.what')}</legend>
        {choice('what', out, () => setOut(true), t('tanks.out'), t('tanks.outText'))}
        {choice('what', !out, () => setOut(false), t('tanks.in'), t('tanks.inText'))}
      </fieldset>
      {out && (
        <div className="grid gap-1">
          <Select id="tank-vehicle" label={t('tanks.vehicle')} value={vehicleId} aria-invalid={(tried && !!error.vehicle) || undefined} onChange={(e) => setVehicleId(e.target.value)}>
            <option value="">{t('tanks.pick')}</option>
            {vehicles.map((v) => <option key={v.id} value={v.id}>{v.plate} · {v.model}</option>)}
          </Select>
          {tried && error.vehicle && <small className="text-[13px] text-destructive">{error.vehicle}</small>}
        </div>
      )}
      <Field
        id="tank-liters" label={t('tanks.liters')} inputMode="decimal" autoComplete="off" maxLength={9}
        value={text} error={tried ? error.liters : ''} onChange={(e) => setText(e.target.value)}
      />
      <fieldset className="grid gap-2">
        <legend className="mb-1.5 text-[13px] font-semibold">{t('tanks.when')}</legend>
        {choice('when', now, () => setNow(true), t('tanks.isNow'), t('tanks.isNowText'))}
        {choice('when', !now, () => setNow(false), t('tanks.past'), t('tanks.pastText'))}
      </fieldset>
      {!now && (
        <Field id="tank-date" type="date" label={t('tanks.date')} min={model.period.from} max={last} value={date} error={tried ? error.date : ''} onChange={(e) => setDate(e.target.value)} />
      )}
      <Actions>
        <Button variant="secondary" onClick={onClose}>{t('app.cancel')}</Button>
        <Button type="submit">{t('app.save')}</Button>
      </Actions>
    </form>
  )
}

function ReadingForm({ tank, onClose, onSaved }: FormProps) {
  const { t } = useTranslation()
  const { model, addTankNote } = useApp()
  const [text, setText] = useState('')
  const [tried, setTried] = useState(false)
  const liters = parseNumber(text)
  const error = liters == null ? t('tanks.badLiters') : tank.capacity != null && liters > tank.capacity ? t('tanks.tooMuch', { n: number(tank.capacity) }) : ''
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (error) return setTried(true)
    addTankNote({ siteId: tank.siteId, kind: 'tank_reading', at: model.closing, liters: liters!, vehicleId: '', now: true })
    onSaved()
  }
  return (
    <form noValidate onSubmit={submit} className="grid gap-4">
      <Field
        id="tank-reading" label={t('tanks.measured')} inputMode="decimal" autoComplete="off" maxLength={9}
        help={t('tanks.should', { n: number(tank.current) })} value={text} error={tried ? error : ''} onChange={(e) => setText(e.target.value)}
      />
      <Actions>
        <Button variant="secondary" onClick={onClose}>{t('app.cancel')}</Button>
        <Button type="submit">{t('app.save')}</Button>
      </Actions>
    </form>
  )
}

/** Everything that came in, went out and was measured, the newest first. */
function Moves({ tanks }: { tanks: AnyTank[] }) {
  const { t } = useTranslation()
  const { model, removeTankNote } = useApp()
  const [siteId, setSiteId] = useState('')
  const [all, setAll] = useState(false)
  const list = useMemo(() => tankMoves(model.data, siteId).filter((e) => tanks.some((x) => x.siteId === e.siteId)), [model.data, siteId, tanks])
  if (!list.length && !siteId) return null
  // What was just written down is always in sight, also if it's from days ago.
  const shown = list.filter((e, i) => all || i < FIRST || isNote(e))
  return (
    <section className="grid gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2><Named name={t('tanks.moves')} tip="moves" /></h2>
        {tanks.length > 1 && (
          <Select id="moves-tank" label={t('tanks.tank')} className="max-md:w-full" value={siteId} onChange={(e) => setSiteId(e.target.value)}>
            <option value="">{t('tanks.all')}</option>
            {tanks.map((x) => <option key={x.siteId} value={x.siteId}>{x.name}</option>)}
          </Select>
        )}
      </div>
      <ul className="rounded-xl border bg-card px-4 tabular-nums">
        {shown.map((e) => {
          const what = t(`tanks.kind.${e.type}`)
          const liters = number(e.data.liters as number)
          const vehicle = model.look.vehicles.get(e.vehicleId)
          return (
            <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 border-t py-2.5 first:border-t-0">
              <span className="flex flex-wrap items-center gap-2">
                <span className={cn('font-medium', e.type === 'tank_reading' && 'font-semibold')}>{what}</span>
                {e.vehicleId && (
                  <a href={href(withReturn(`admin/vehiculos/${encodeURIComponent(e.vehicleId)}`))} className={cn(linkStyle, 'py-0')}>
                    <Plate>{vehicle?.plate ?? e.vehicleId}</Plate>
                  </a>
                )}
                {isNote(e) && <Badge tone="info" icon={Sparkles}>{t('tanks.made')}</Badge>}
              </span>
              <b className="text-right font-semibold">
                {e.type === 'tank_dispense' ? '−' : e.type === 'tank_receipt' ? '+' : ''}{t('units.liters', { n: liters })}
              </b>
              <span className="text-[13px] text-subtle-foreground">
                {isNote(e) && !e.data.order ? day(e.occurredAt) : dayHour(e.occurredAt)} · {model.look.sites.get(e.siteId)?.name}
              </span>
              {isNote(e) && (
                <LinkButton className="justify-self-end py-0 text-[13px]" aria-label={t('tanks.removeOf', { what, n: liters })} onClick={() => removeTankNote(e.id)}>
                  {t('tanks.remove')}
                </LinkButton>
              )}
            </li>
          )
        })}
      </ul>
      {list.length > shown.length && (
        <LinkButton className="justify-self-start" onClick={() => setAll(true)}>{t('tanks.seeAll', { n: number(list.length) })}</LinkButton>
      )}
    </section>
  )
}
