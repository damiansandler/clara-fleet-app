import { Check, Eye, type LucideIcon, Minus, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Named, type Tip } from '@/components/Tip'
import { Badge, Card, InfoTip, type Tone } from '@/components/ui'
import { day, dayHour, longDate, money, number } from '@/lib/format'
import type { Evidence } from '@/rules/evidence'

/** Location, odometer and price of one fill-up, with what each one is compared with. */
export function EvidenceCard({ evidence, paid }: { evidence: Evidence; paid: boolean }) {
  const { t } = useTranslation()
  return (
    // On a narrow screen what has to be answered goes first.
    <Card className="grid gap-1 shadow-card max-xl:order-last">
      <h2 className="flex items-center gap-0.5">
        {t('evidence.title')}
        <InfoTip what={t('evidence.title')}>{t('evidence.about')}</InfoTip>
      </h2>
      <div className="divide-y">
        <Distance x={evidence.distance} paid={paid} />
        <Odometer x={evidence.odometer} />
        <Price x={evidence.price} />
      </div>
    </Card>
  )
}

function Row(props: { name: string; tip: Tip; main?: string; badge?: [Tone, LucideIcon, string]; children: ReactNode }) {
  const [tone, icon, text] = props.badge ?? []
  return (
    <div className="grid gap-1 py-3 tabular-nums last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[13px] font-medium text-muted-foreground"><Named name={props.name} tip={props.tip} /></h3>
        {tone && icon && <Badge tone={tone} icon={icon}>{text}</Badge>}
      </div>
      {props.main && <p className="text-lg font-semibold">{props.main}</p>}
      <p className="text-[13px] text-subtle-foreground">{props.children}</p>
    </div>
  )
}

function Distance({ x, paid }: { x: Evidence['distance']; paid: boolean }) {
  const { t } = useTranslation()
  const name = t('evidence.distance')
  if ('missing' in x) {
    return <Row name={name} tip="distance">{t({ vehicle: 'evidence.noVehicle', signal: 'evidence.noSignal', station: 'evidence.noStation' }[x.missing])}</Row>
  }
  const minutes = Math.round(x.minutes)
  const hours = Math.round(x.minutes / 60)
  const ago = minutes < 120 ? t('evidence.minutes', { count: minutes, n: number(minutes) }) : t('units.hours', { count: hours })
  const badges: Partial<Record<typeof x.state, [Tone, LucideIcon, string]>> = {
    near: ['success', Check, t('evidence.near')],
    far: ['warning', TriangleAlert, t('evidence.far')],
    old: ['neutral', Minus, t('evidence.oldBadge')],
  }
  return (
    <Row name={name} tip="distance" main={t('evidence.km', { n: number(x.km, 1, 1) })} badge={badges[x.state]}>
      {[
        t(paid ? 'evidence.signal' : 'evidence.signalRequest', { date: dayHour(x.signalAt), ago }),
        x.state === 'old' ? t('evidence.old', { n: number(x.maxAge!) }) : x.limit != null && t('evidence.limit', { n: number(x.limit) }),
      ].filter(Boolean).join(' ')}
    </Row>
  )
}

function Odometer({ x }: { x: Evidence['odometer'] }) {
  const { t } = useTranslation()
  const name = t('evidence.odometer')
  if ('missing' in x) return <Row name={name} tip="fillOdometer">{t(x.missing === 'request' ? 'evidence.noRequest' : 'evidence.noValue')}</Row>
  const badges: Partial<Record<typeof x.state, [Tone, LucideIcon, string]>> = {
    forward: ['success', Check, t('evidence.forward')],
    back: ['warning', TriangleAlert, t('evidence.back')],
  }
  const before = x.before && number(x.before.value, 0)
  return (
    <Row name={name} tip="fillOdometer" main={t('evidence.km', { n: number(x.value, 0) })} badge={badges[x.state]}>
      {[
        !x.before ? t('evidence.first') : x.before.at ? t('evidence.before', { date: day(x.before.at), n: before }) : t('evidence.opening', { n: before }),
        x.km != null && t('evidence.run', { n: number(x.km, 0) }),
      ].filter(Boolean).join(' ')}
    </Row>
  )
}

function Price({ x }: { x: Evidence['price'] }) {
  const { t } = useTranslation()
  const name = t('evidence.price')
  if ('missing' in x) return <Row name={name} tip="fillPrice">{t('evidence.noLiters')}</Row>
  const badges: Record<typeof x.state, [Tone, LucideIcon, string]> = {
    same: ['success', Check, t('evidence.same')],
    over: ['warning', TriangleAlert, t('evidence.overBadge')],
    under: ['info', Eye, t('evidence.underBadge')],
    none: ['neutral', Minus, t('evidence.none')],
  }
  return (
    <Row name={name} tip="fillPrice" main={money(x.paid)} badge={badges[x.state]}>
      {[
        x.agreed != null
          ? t('evidence.agreed', { price: money(x.agreed) })
          : x.expiredOn ? t('evidence.expired', { date: longDate(x.expiredOn) }) : t('evidence.notAgreed'),
        x.list != null && t('evidence.list', { price: money(x.list) }),
        x.extra !== 0 && t(x.extra > 0 ? 'evidence.over' : 'evidence.under', { amount: money(Math.abs(x.extra)) }),
        x.from === 'request' && t('evidence.fromRequest'),
        x.from === 'charge' && t('evidence.fromCharge'),
      ].filter(Boolean).join(' ')}
    </Row>
  )
}
