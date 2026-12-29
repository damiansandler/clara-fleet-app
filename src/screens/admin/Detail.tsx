import {
  Ban, Check, CheckCheck, Clock, CreditCard, Eye, FileText, Hand, type LucideIcon, Minus, Smartphone, TriangleAlert,
} from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { findingText, findingTitle } from '@/components/finding-text'
import { ReasonPicker, reasonText, useReason } from '@/components/ReasonPicker'
import { Alert, Badge, Button, Card, InfoTip, linkStyle, LinkButton, Simulated, type Tone } from '@/components/ui'
import type { Question } from '@/closing/resolve'
import type { Purchase } from '@/data/model'
import { netCharge } from '@/data/operations'
import { cn } from '@/lib/cn'
import { day, dayHour, list, money, number, requestName, word } from '@/lib/format'
import { href, useRoute } from '@/lib/router'
import type { Finding } from '@/rules/decide'
import { admitsException, canPay, stageOf } from '@/rules/exception'
import type { NewRequest } from '@/rules/new-request'
import { Layout } from './Layout'
import { LimitDialog } from './LimitDialog'
import { RequestBadges, StateBadge } from '@/components/state-badge'
import { driverName } from './Purchases'
import { AskReceipt } from './AskReceipt'
import { Resolve } from './Resolve'

export function Detail({ id }: { id: string }) {
  const { t } = useTranslation()
  const { model, work } = useApp()
  const { query } = useRoute()
  const of = encodeURIComponent(query.get('de') ?? '')
  const [back, name] = {
    dashboard: ['admin', 'detail.backDashboard'],
    vehiculo: [`admin/vehiculos/${of}`, 'detail.backVehicle'],
    conductor: [`admin/conductores?conductor=${of}`, 'detail.backDriver'],
  }[query.get('desde') ?? ''] ?? ['admin/cargas', 'detail.back']
  const request = work.requests.find((r) => r.id === id)
  const purchase = model.byId.get(id)
  return (
    <Layout section="purchases">
      <a href={href(back)} className={cn(linkStyle, 'justify-self-start')}>
        {t(name)}
      </a>
      {request ? <NewDetail request={request} /> : purchase ? <HistoryDetail purchase={purchase} /> : <p>{t('detail.missing')}</p>}
    </Layout>
  )
}

const Heading = ({ id, about, badge }: { id: string; about: string[]; badge: ReactNode }) => (
  <div className="-mt-5 flex flex-wrap items-start justify-between gap-3">
    <div>
      <h1 tabIndex={-1}>{requestName(id)}</h1>
      <p className="text-subtle-foreground">{about.filter(Boolean).join(' · ')}</p>
    </div>
    {badge}
  </div>
)

const columns = 'grid items-start gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]'

const TILE: Record<Tone, string> = {
  success: 'bg-success-bg text-success',
  warning: 'bg-warning-bg text-warning',
  destructive: 'bg-destructive-bg text-destructive',
  info: 'bg-info-bg text-info',
  neutral: 'bg-neutral-bg text-neutral',
}

function Step(props: {
  tone: Tone
  icon: LucideIcon
  title: ReactNode
  text?: ReactNode
  amount?: number
  children?: ReactNode
}) {
  const Icon = props.icon
  return (
    <li className="group relative grid grid-cols-[32px_minmax(0,1fr)_auto] gap-x-3 gap-y-1 pb-5 last:pb-0">
      <span aria-hidden className="absolute top-8 bottom-0 left-[15.5px] w-px bg-border-strong group-last:hidden" />
      <span className={cn('row-span-3 grid size-8 place-items-center rounded-md', TILE[props.tone])}>
        <Icon className="size-[18px]" strokeWidth={1.5} aria-hidden />
      </span>
      <h3 className="flex items-center gap-0.5 font-semibold">{props.title}</h3>
      {props.amount != null && <span className="font-semibold tabular-nums">{money(props.amount)}</span>}
      {props.text && <div className="col-span-2 col-start-2 text-[13px] text-subtle-foreground tabular-nums">{props.text}</div>}
      {props.children && <div className="col-span-2 col-start-2 mt-1">{props.children}</div>}
    </li>
  )
}

function RuleLink({ code, fleetId, from }: { code: string; fleetId: string; from: string }) {
  const { t } = useTranslation()
  const query = new URLSearchParams({ flota: fleetId, regla: code, carga: from })
  return (
    <a
      href={href(`admin/reglas?${query}`)}
      className={cn(linkStyle, 'justify-self-start')}
      aria-label={t('detail.seeRuleOf', { rule: t(`rules.name.${code}`) })}
    >
      {t('detail.seeRule')}
    </a>
  )
}

function Findings(props: { findings: Finding[]; tone: Tone; fleetId: string; from: string; lead?: string }) {
  const { t } = useTranslation()
  return (
    <Alert tone={props.tone}>
      {props.findings.map((f) => (
        <div key={f.code} className="grid gap-0.5">
          <b className="font-semibold">{findingTitle(t, f)}</b>
          <p>
            {f.action === 'reject' && props.lead ? `${props.lead} ` : ''}
            {findingText(t, f)}
          </p>
          <RuleLink code={f.code} fleetId={props.fleetId} from={props.from} />
        </div>
      ))}
    </Alert>
  )
}

function HistoryDetail({ purchase }: { purchase: Purchase }) {
  const { t } = useTranslation()
  const { model } = useApp()
  const { op, labels, overcharge } = purchase
  const { settled } = purchase
  const vehicle = settled.vehicleId ? model.look.vehicles.get(settled.vehicleId) : undefined
  const fleetName = (id: string) => model.data.fleets.find((f) => f.id === id)?.name ?? id
  const request = op.request
  const late = request && op.authorization && Date.parse(request.availableAt) > Date.parse(op.authorization.at)

  // Whether there was a request is already said in its own step.
  const facts = purchase.review.findings.filter((f) => f.code !== 'no-request' && f.code !== 'late-request')
  const lead = op.reversal ? t('detail.cancelledAfter') : op.clearing ? t('detail.paidAnyway') : t('detail.approvedAnyway')
  const declined = op.authorization && !op.authorization.approved
  const solved = (questions: Question[]) =>
    settled.answers.some((r) => questions.includes(r.question)) && !settled.open.some((q) => questions.includes(q))

  const requestStep = request ? (
    <Step
      key="request"
      tone="info"
      icon={Smartphone}
      title={t('detail.request')}
      amount={request.amount}
      text={[
        dayHour(request.at),
        word('channel', request.channel),
        t('detail.requestText', { liters: number(request.liters), fuel: word('fuel', request.fuel) }),
      ]
        .filter(Boolean)
        .join(' · ')}
    >
      {late && (
        <Alert tone="warning" title={t('detail.lateTitle', { date: dayHour(request.availableAt) })}>
          <p>{t('detail.lateText')}</p>
        </Alert>
      )}
    </Step>
  ) : (
    <Step key="request" tone="warning" icon={TriangleAlert} title={t('detail.noRequest')} text={t('detail.noRequestText')} />
  )
  const authorizationStep = op.authorization && (
    <Step
      key="authorization"
      tone={declined ? 'neutral' : facts.length ? 'warning' : 'success'}
      icon={declined ? Minus : facts.length ? TriangleAlert : Check}
      title={t(declined ? 'detail.declined' : facts.length ? 'detail.authorizedWarn' : 'detail.authorized')}
      amount={op.authorization.amount}
      text={dayHour(op.authorization.at)}
    >
      {facts.length > 0 && (
        <Findings findings={facts} tone="warning" fleetId={op.fleetId} from={op.id} lead={declined ? '' : lead} />
      )}
    </Step>
  )

  return (
    <>
      <Heading
        id={op.id}
        about={[
          vehicle ? `${vehicle.model} ${vehicle.plate}` : t('detail.noVehicle'),
          request ? driverName(model.data.assignments, request.driverId) : t('driver.card', { id: op.cardId }),
          model.look.sites.get(op.siteId)?.name ?? op.siteId,
          fleetName(op.fleetId),
        ]}
        badge={<StateBadge state={purchase.state} />}
      />
      <NextToReview purchase={purchase} />
      <div className={columns}>
        <Card className="shadow-card">
          <h2 className="mb-4">{t('detail.path')}</h2>
          <ol>
            {late ? [authorizationStep, requestStep] : [requestStep, authorizationStep]}
            {op.reversal && <Step tone="neutral" icon={Minus} title={t('detail.cancelled')} text={dayHour(op.reversal.at)} />}
            {op.clearing ? (
              <Step
                tone="info"
                icon={CreditCard}
                title={<Term name="charge" />}
                amount={op.clearing.amount}
                text={[dayHour(op.clearing.at), op.clearing.deliveries > 1 && t('detail.twice')].filter(Boolean).join(' · ')}
              />
            ) : (
              !op.reversal && !declined && <Step tone="neutral" icon={Clock} title={<Term name="charge" />} text={t('detail.pending')} />
            )}
            {op.adjustments.map((a) => (
              <Step key={a.at + a.amount} tone="info" icon={CreditCard} title={t('detail.adjustment')} amount={a.amount} text={dayHour(a.at)} />
            ))}
            {op.receipt ? (
              <Step
                tone="info"
                icon={FileText}
                title={<Term name="receipt" />}
                amount={op.receipt.amount}
                text={[
                  dayHour(op.receipt.at),
                  op.receipt.availableAt !== op.receipt.at && t('detail.arrived', { date: dayHour(op.receipt.availableAt) }),
                  t('units.liters', { n: number(op.receipt.liters) }),
                  op.receipt.plate ? t('detail.plate', { plate: op.receipt.plate }) : t('detail.noPlate'),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              >
                {overcharge && (
                  <Alert tone="warning" title={t('price.title')}>
                    <p>
                      {t('price.text', {
                        paid: money(overcharge.paid),
                        agreed: money(overcharge.agreed),
                        amount: money(overcharge.amount),
                      })}
                    </p>
                    <RuleLink code="price" fleetId={op.fleetId} from={op.id} />
                  </Alert>
                )}
              </Step>
            ) : (
              !declined && <Step tone="neutral" icon={Clock} title={<Term name="receipt" />} text={t('detail.pending')} />
            )}
            {op.invoice ? (
              <Step tone="info" icon={FileText} title={<Term name="invoice" />} amount={op.invoice.amount} text={dayHour(op.invoice.at)} />
            ) : (
              !declined && <Step tone="neutral" icon={Clock} title={<Term name="invoice" />} text={t('detail.pending')} />
            )}
          </ol>
        </Card>

        <div className="grid gap-4">
          <Card className="divide-y shadow-card">
            <div className="grid gap-2 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2>{t('detail.papers')}</h2>
                {solved(PAPERS) ? <Solved /> : <PapersBadge papers={labels.papers} />}
              </div>
              <PapersText purchase={purchase} />
              <div className="empty:hidden"><AskReceipt purchase={purchase} /></div>
              <Resolve purchase={purchase} questions={PAPERS} />
            </div>
            <div className="grid gap-2 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2>{t('detail.vehicle')}</h2>
                {solved(VEHICLE) ? (
                  <Solved />
                ) : labels.vehicle === 'confirmed' ? (
                  <Badge tone="success" icon={Check}>{t('detail.confirmed')}</Badge>
                ) : (
                  <Badge tone="warning" icon={Eye}>{t('detail.doubt')}</Badge>
                )}
              </div>
              <VehicleText purchase={purchase} />
              <Resolve purchase={purchase} questions={VEHICLE} />
              {vehicle && vehicle.fleetId !== op.fleetId && (
                <p className="text-subtle-foreground">{t('detail.otherFleet', { fleet: fleetName(vehicle.fleetId) })}</p>
              )}
            </div>
          </Card>
          {purchase.state !== 'void' && <Compare purchase={purchase} />}
        </div>
      </div>
    </>
  )
}

const PAPERS: Question[] = ['repeated-invoice', 'amount', 'shop']
const VEHICLE: Question[] = ['vehicle']

function Solved() {
  const { t } = useTranslation()
  return <Badge tone="success" icon={Check}>{t('detail.resolved')}</Badge>
}

/** After answering, the way to the next one, without going back to the list. */
function NextToReview({ purchase }: { purchase: Purchase }) {
  const { t } = useTranslation()
  const { model } = useApp()
  const from = useRoute().query.get('desde') === 'dashboard' ? '?desde=dashboard' : ''
  const pending = model.purchases.filter((p) => p.state === 'review')
  if (!purchase.settled.answers.length || purchase.state === 'review' || !pending.length) return null
  const next = pending.find((p) => p.op.at > purchase.op.at) ?? pending[0]
  return (
    <a href={href(`admin/cargas/${encodeURIComponent(next.op.id)}${from}`)} className={cn(linkStyle, '-mt-3 justify-self-start')}>
      {t('detail.next', { count: pending.length })}
    </a>
  )
}

/** The charge next to what each document says, to compare them at a glance. */
function Compare({ purchase }: { purchase: Purchase }) {
  const { t } = useTranslation()
  const { work, setReviewed } = useApp()
  const { op } = purchase
  const reviewed = work.reviewed.includes(op.id)
  const charged = netCharge(op)
  const row = (name: string, amount: number | null | undefined, note: string) => {
    const differs = amount != null && charged != null && Math.abs(amount - charged) >= 0.005
    return (
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-t py-2.5">
        <dt>
          {name}
          {note && <span className="block text-[13px] text-subtle-foreground">{note}</span>}
        </dt>
        <dd className={cn('font-semibold tabular-nums', differs && 'text-destructive', amount == null && 'font-normal text-subtle-foreground')}>
          {amount == null ? t('detail.noData') : money(amount)}
        </dd>
      </div>
    )
  }
  return (
    <Card className="grid gap-3 shadow-card">
      <h2 className="flex items-center gap-0.5">
        {t('detail.compare')}
        <InfoTip what={t('detail.compare')}>{t('detail.compareInfo')}</InfoTip>
      </h2>
      <dl>
        {row(t('detail.charge'), charged, op.adjustments.length ? t('detail.withAdjustment') : '')}
        {row(
          t('detail.receipt'),
          op.receipt?.amount,
          op.receipt
            ? [
                t('units.liters', { n: number(op.receipt.liters) }),
                op.receipt.plate ? t('detail.plate', { plate: op.receipt.plate }) : t('detail.noPlate'),
              ].join(' · ')
            : '',
        )}
        {row(t('detail.invoice'), op.invoice?.amount, '')}
      </dl>
      <div className="grid justify-items-start gap-1.5">
        {reviewed && (
          <span className="flex items-center gap-1.5 font-semibold text-success">
            <CheckCheck className="size-4" aria-hidden />
            {t('detail.reviewed')}
          </span>
        )}
        <Button variant="secondary" size="small" onClick={() => setReviewed(op.id, !reviewed)}>
          {t(reviewed ? 'detail.unmarkReviewed' : 'detail.markReviewed')}
        </Button>
        <p className="text-[13px] text-subtle-foreground">{t('detail.reviewedInfo')}</p>
      </div>
    </Card>
  )
}

function Term({ name }: { name: 'charge' | 'receipt' | 'invoice' }) {
  const { t } = useTranslation()
  const what = t(`detail.${name}`)
  return (
    <>
      {what}
      <InfoTip what={what}>{t(`detail.what${name[0].toUpperCase()}${name.slice(1)}`)}</InfoTip>
    </>
  )
}

function PapersBadge({ papers }: { papers: Purchase['labels']['papers'] }) {
  const { t } = useTranslation()
  const look = {
    match: { tone: 'success', icon: Check },
    mismatch: { tone: 'destructive', icon: TriangleAlert },
    waiting: { tone: 'neutral', icon: Clock },
    void: { tone: 'neutral', icon: Minus },
  } as const
  return <Badge {...look[papers]}>{t(`detail.${papers}`)}</Badge>
}

function PapersText({ purchase: { op, labels } }: { purchase: Purchase }) {
  const { t } = useTranslation()
  const text = (key: string, values?: object) => t(`detail.papersText.${key}`, { ...values })
  if (labels.papers === 'match') return <p>{text(op.adjustments.length ? 'matchAdjusted' : 'match')}</p>
  if (labels.papers === 'void') return <p>{text('void')}</p>
  return labels.papersReasons.map((r) => (
    <p key={r}>
      {r === 'amount'
        ? text(labels.difference >= 0 ? 'amountMore' : 'amountLess', { amount: money(Math.abs(labels.difference)) })
        : text(r, { list: list(labels.sharedWith), amount: money(labels.shopAmount) })}
    </p>
  ))
}

function VehicleText({ purchase: { op, labels } }: { purchase: Purchase }) {
  const { t } = useTranslation()
  const { model } = useApp()
  const text = (key: string, values?: object) => t(`detail.vehicleText.${key}`, { ...values })
  const vehicle = labels.vehicleId ? model.look.vehicles.get(labels.vehicleId) : undefined
  if (labels.vehicle === 'confirmed') return <p>{text('confirmed')}</p>
  const options = labels.candidates.map((c) =>
    text('candidate', { plate: model.look.vehicles.get(c.vehicleId)?.plate ?? c.vehicleId, driver: c.driverName }),
  )
  return labels.vehicleReasons.map((r) => {
    if (r === 'no-request') {
      return (
        <p key={r}>
          {text(r)} {options.length > 0 && text('candidates', { list: options.join(` ${t('app.or')} `) })}
        </p>
      )
    }
    const since = r === 'retired' && vehicle?.retiredOn
    return (
      <p key={r}>
        {text(since ? 'retiredSince' : r, {
          receipt: op.receipt?.plate,
          request: vehicle?.plate,
          day: day(op.at),
          since: since ? day(since) : '',
          asked: word('fuel', op.request?.fuel ?? ''),
          uses: word('fuel', vehicle?.fuel ?? ''),
        })}
      </p>
    )
  })
}

function NewDetail({ request }: { request: NewRequest }) {
  const { t } = useTranslation()
  const { model, work } = useApp()
  const [editing, setEditing] = useState(false)
  const card = model.look.cards.get(request.cardId)
  const vehicle = model.look.vehicles.get(request.vehicleId)
  const site = model.look.sites.get(request.siteId)
  const fleetId = card?.fleetId ?? ''
  const reasons = request.decision.findings.filter((f) => f.action === 'reject')
  const alerts = request.decision.findings.filter((f) => f.action === 'warn')
  const rejected = reasons.length > 0
  const overLimit = reasons.find((f) => f.code === 'card-limit')
  const now = work.limits[request.cardId] ?? card?.limit
  const stage = stageOf(request)
  const payable = canPay(request)

  return (
    <>
      <Heading
        id={request.id}
        about={[
          t('detail.newOf', { driver: driverName(model.data.assignments, request.driverId) }),
          vehicle ? `${vehicle.model} ${vehicle.plate}` : '',
          model.data.fleets.find((f) => f.id === fleetId)?.name ?? '',
        ]}
        badge={<RequestBadges request={request} />}
      />
      <div className={columns}>
        <Card className="shadow-card">
          <h2 className="mb-4">{t('detail.path')}</h2>
          <ol>
            <Step
              tone="info"
              icon={Smartphone}
              title={t('detail.request')}
              amount={request.amount}
              text={[
                dayHour(request.at),
                site?.name ?? request.siteId,
                t('detail.requestText', { liters: number(request.liters), fuel: word('fuel', request.fuel) }),
                request.odometer != null && t('detail.odometer', { n: number(request.odometer, 0) }),
              ]
                .filter(Boolean)
                .join(' · ')}
            />
            <Step
              tone={rejected ? 'destructive' : 'success'}
              icon={rejected ? Ban : Check}
              title={t(rejected ? 'detail.rejectedBefore' : 'detail.approvedBefore')}
              text={(rejected ? reasons : alerts).map((f) => findingTitle(t, f)).join('. ') || t('detail.allGood')}
            />
            {request.asked && (
              <Step
                tone="info"
                icon={Hand}
                title={t('detail.asked')}
                text={[dayHour(request.asked.at), reasonText(t, request.asked.reason)].join(' · ')}
              />
            )}
            {request.answer && (
              <Step
                tone={request.answer.granted ? 'success' : 'destructive'}
                icon={request.answer.granted ? Check : Ban}
                title={t(request.answer.granted ? 'exception.granted' : 'exception.denied')}
                text={[t('bar.admin'), dayHour(request.answer.at), reasonText(t, request.answer.reason)].join(' · ')}
              />
            )}
            {payable && (
              <Step tone="neutral" icon={Clock} title={t('detail.docs')}>
                <Simulated>{t('detail.docsNew')}</Simulated>
              </Step>
            )}
          </ol>
          {request.noLocation && <p className="mt-4 border-t pt-3 text-[13px] text-subtle-foreground">{t('detail.noLocation')}</p>}
        </Card>
        <div className="grid gap-4">
          {(stage === 'asked' || stage === 'rejected') && admitsException(request.decision) && <Exception request={request} />}
          {rejected && (
            <Card className="grid gap-3 shadow-card">
              <h2>{t('detail.rejectReason')}</h2>
              <Findings findings={reasons} tone="destructive" fleetId={fleetId} from={request.id} />
              {!admitsException(request.decision) && <p className="text-subtle-foreground">{t('exception.never')}</p>}
              {overLimit && card && (
                <div>
                  <p className="text-subtle-foreground">
                    {now != null && now !== overLimit.limit ? t('detail.limitNow', { amount: money(now) }) : t('detail.limitHint')}
                  </p>
                  <LinkButton onClick={() => setEditing(true)}>{t('detail.changeLimit')}</LinkButton>
                </div>
              )}
            </Card>
          )}
          {alerts.length > 0 && (
            <Card className="grid gap-3 shadow-card">
              <div>
                <h2>{t('detail.alerts')}</h2>
                {!rejected && <p className="text-subtle-foreground">{t('detail.alertsText')}</p>}
              </div>
              <Findings findings={alerts} tone="warning" fleetId={fleetId} from={request.id} />
            </Card>
          )}
          {!rejected && !alerts.length && (
            <Card className="shadow-card">
              <h2>{t('detail.nothing')}</h2>
              <p className="text-subtle-foreground">{t('detail.nothingText')}</p>
            </Card>
          )}
        </div>
      </div>
      <LimitDialog fleetId={fleetId} cardId={request.cardId} open={editing} onClose={() => setEditing(false)} />
    </>
  )
}

/** Lets one request through, or doesn't, with a reason. Limits and rules stay the same. */
function Exception({ request }: { request: NewRequest }) {
  const { t } = useTranslation()
  const { model, answer } = useApp()
  const [granting, setGranting] = useState<boolean | null>(null)
  const reason = useReason()
  const driver = driverName(model.data.assignments, request.driverId)
  const site = model.look.sites.get(request.siteId)?.name ?? request.siteId
  const choose = (granted: boolean) => {
    reason.setCode('')
    setGranting(granted)
  }
  const confirm = () => {
    const why = reason.read()
    if (why && granting != null) answer(request.id, granting, why)
  }
  return (
    <Card className="grid gap-3 border-foreground shadow-card">
      <h2>{t('exception.title')}</h2>
      <div>
        <p>{request.asked ? t('exception.askedBy', { driver, site }) : t('exception.notAsked')}</p>
        {request.asked && <p>{t('exception.driverReason', { reason: reasonText(t, request.asked.reason) })}</p>}
      </div>
      <p className="text-[13px] text-subtle-foreground">
        {t('exception.scope', { amount: money(request.amount), liters: number(request.liters) })}
      </p>
      {granting == null ? (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => choose(true)}>{t('exception.yes')}</Button>
          {request.asked && (
            <Button variant="secondary" onClick={() => choose(false)}>
              {t('exception.no')}
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-3">
          <h3 className="font-semibold">{t(granting ? 'exception.pickYes' : 'exception.pickNo')}</h3>
          <ReasonPicker
            id="exception-why"
            options={granting ? ['trip-ok', 'station-ok', 'called'] : ['other-station', 'not-justified', 'can-wait']}
            reason={reason}
          />
          <div className="flex flex-wrap gap-2">
            <Button onClick={confirm}>{t(granting ? 'exception.yes' : 'exception.no')}</Button>
            <Button variant="secondary" onClick={() => setGranting(null)}>
              {t('app.cancel')}
            </Button>
          </div>
        </div>
      )}
    </Card>
  )
}
