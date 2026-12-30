import {
  Ban, Check, CheckCheck, Clock, CreditCard, Eye, FileText, Hand, type LucideIcon, Minus, Smartphone, TriangleAlert,
} from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { nextOne } from '@/closing/pending'
import { BackLink } from '@/components/BackLink'
import { findingText, findingTitle } from '@/components/finding-text'
import { ReasonPicker, reasonText, useReason } from '@/components/ReasonPicker'
import { Ticket } from '@/components/Ticket'
import { Named } from '@/components/Tip'
import { Alert, Badge, Button, Card, Dialog, InfoTip, linkStyle, LinkButton, type Tone } from '@/components/ui'
import type { Question } from '@/closing/resolve'
import type { Purchase } from '@/data/model'
import { netCharge } from '@/data/operations'
import { cn } from '@/lib/cn'
import { day, dayHour, list, money, number, requestName, word } from '@/lib/format'
import { href, returnPath, useRoute, withReturn } from '@/lib/router'
import type { Finding } from '@/rules/decide'
import { fuelItems } from '@/rules/prices'
import { type PathStep, pathOf } from '@/closing/path'
import { evidenceOf, evidenceOfRequest } from '@/rules/evidence'
import { admitsException, canPay, stageOf } from '@/rules/exception'
import type { NewRequest } from '@/rules/new-request'
import { Kind } from './Kind'
import { Layout } from './Layout'
import { LimitDialog } from './LimitDialog'
import { RequestBadges, StateBadge } from '@/components/state-badge'
import { driverName } from './Purchases'
import { AskReceipt } from './AskReceipt'
import { EvidenceCard } from './EvidenceCard'
import { GiveBack } from './GiveBack'
import { Simulate, SimulatedNow } from './Simulate'
import { Resolve } from './Resolve'

export function Detail({ id }: { id: string }) {
  const { t } = useTranslation()
  const { model, work } = useApp()
  const request = work.requests.find((r) => r.id === id)
  const purchase = model.byId.get(id)
  return (
    <Layout section="purchases">
      <BackLink path="admin/cargas" name={t('detail.back')} />
      {purchase ? <HistoryDetail purchase={purchase} request={request} /> : request ? <NewDetail request={request} /> : <p>{t('detail.missing')}</p>}
    </Layout>
  )
}

/** A name in the heading that opens its own page, and comes back to this purchase. */
const To = ({ path, children }: { path: string; children: ReactNode }) => (
  <a href={href(withReturn(path))} className={linkStyle}>{children}</a>
)
const toVehicle = (v: { id: string; model: string; plate: string } | undefined) =>
  v && <To path={`admin/vehiculos/${encodeURIComponent(v.id)}`}>{v.model} {v.plate}</To>
const toDriver = (id: string, name: string) => <To path={`admin/conductores?conductor=${encodeURIComponent(id)}`}>{name}</To>
const toCard = (id: string, name: string) => <To path={`admin/tarjetas/${encodeURIComponent(id)}`}>{name}</To>
const toStation = (id: string, name: string | undefined) =>
  name ? <To path={`admin/estaciones/${encodeURIComponent(id)}`}>{name}</To> : id

const Heading = ({ id, about, badge }: { id: string; about: ReactNode[]; badge: ReactNode }) => (
  <div className="-mt-5 flex flex-wrap items-start justify-between gap-3">
    <div>
      <Kind of="purchases" />
      <h1 tabIndex={-1}>{requestName(id)}</h1>
      <ul className="flex flex-wrap items-center gap-x-2 text-subtle-foreground">
        {about.filter(Boolean).map((x, i) => (
          <li key={i} className="flex items-center gap-x-2">
            {i > 0 && <span aria-hidden>·</span>}
            {x}
          </li>
        ))}
      </ul>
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

function RuleLink({ code, fleetId }: { code: string; fleetId: string }) {
  const { t } = useTranslation()
  const query = new URLSearchParams({ flota: fleetId, regla: code })
  return (
    <a
      href={href(withReturn(`admin/reglas?${query}`))}
      className={cn(linkStyle, 'justify-self-start')}
      aria-label={t('detail.seeRuleOf', { rule: t(`rules.name.${code}`) })}
    >
      {t('detail.seeRule')}
    </a>
  )
}

function Findings(props: { findings: Finding[]; tone: Tone; fleetId: string; lead?: string }) {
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
          <RuleLink code={f.code} fleetId={props.fleetId} />
        </div>
      ))}
    </Alert>
  )
}

/** `request`: if it was made in the demo, with what the app and the Admin answered. Its charge and papers are simulated. */
function HistoryDetail({ purchase, request: made }: { purchase: Purchase; request?: NewRequest }) {
  const { t } = useTranslation()
  const { model, work } = useApp()
  const [ticket, setTicket] = useState(false)
  const { op, labels, overcharge } = purchase
  const { settled } = purchase
  const vehicle = settled.vehicleId ? model.look.vehicles.get(settled.vehicleId) : undefined
  const fleetName = (id: string) => model.data.fleets.find((f) => f.id === id)?.name ?? id
  const request = op.request
  const late = request && op.authorization && Date.parse(request.availableAt) > Date.parse(op.authorization.at)

  // Whether there was a request is already said in its own step.
  const facts = made ? [] : purchase.review.findings.filter((f) => f.code !== 'no-request' && f.code !== 'late-request')
  const lead = op.reversal ? t('detail.cancelledAfter') : op.clearing ? t('detail.paidAnyway') : t('detail.approvedAnyway')
  const declined = op.authorization && !op.authorization.approved
  const solved = (questions: Question[]) =>
    settled.answers.some((r) => questions.includes(r.question)) && !settled.open.some((q) => questions.includes(q))

  const requestStep = request ? (
    <Step
      key="request"
      tone="info"
      icon={Smartphone}
      title={<Named name={t('detail.request')} tip="request" />}
      amount={request.amount}
      text={[
        dayHour(request.at),
        word('channel', request.channel),
        t('detail.requestText', { liters: number(request.liters), fuel: word('fuel', request.fuel) }),
        made?.odometer != null && t('detail.odometer', { n: number(made.odometer, 0) }),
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
      title={declined ? t('detail.declined') : <Named name={t(facts.length ? 'detail.authorizedWarn' : 'detail.authorized')} tip="authorized" />}
      amount={op.authorization.amount}
      text={dayHour(op.authorization.at)}
    >
      {facts.length > 0 && (
        <Findings findings={facts} tone="warning" fleetId={op.fleetId} lead={declined ? '' : lead} />
      )}
    </Step>
  )

  const pendingStep = (name: 'charge' | 'receipt' | 'invoice') => (
    <Step key={name} tone="neutral" icon={Clock} title={<Term name={name} />} text={t('detail.pending')} />
  )
  /** What was simulated says so in its own line */
  const when = (at: string) => (made ? `${t('payment.mark')} · ${dayHour(at)}` : dayHour(at))
  const receiptStep = () =>
    op.receipt ? (
      <Step
        key="receipt"
        tone="info"
        icon={FileText}
        title={<Term name="receipt" />}
        amount={op.receipt.amount}
        text={[
          when(op.receipt.at),
          op.receipt.availableAt !== op.receipt.at && t('detail.arrived', { date: dayHour(op.receipt.availableAt) }),
          op.receipt.liters != null && t('units.liters', { n: number(op.receipt.liters) }),
          op.receipt.plate ? t('detail.plate', { plate: op.receipt.plate }) : t('detail.noPlate'),
        ]
          .filter(Boolean)
          .join(' · ')}
      >
        <LinkButton onClick={() => setTicket(true)}>{t('ticket.see')}</LinkButton>
        {overcharge && (
          <Alert tone="warning" title={t('price.title')}>
            <p>
              {t('price.text', {
                paid: money(overcharge.paid),
                agreed: money(overcharge.agreed),
                amount: money(overcharge.amount),
              })}
            </p>
            <RuleLink code="price" fleetId={op.fleetId} />
          </Alert>
        )}
      </Step>
    ) : (
      pendingStep('receipt')
    )
  const step = (s: PathStep, i: number) => {
    if (s.kind === 'request') return requestStep
    if (s.kind === 'authorization') return made ? <DecisionSteps key="decision" request={made} /> : authorizationStep
    if (s.kind === 'reversal') return <Step key="reversal" tone="neutral" icon={Minus} title={t('detail.cancelled')} text={when(s.at!)} />
    if (s.kind === 'receipt') return receiptStep()
    if (s.kind === 'adjustment') {
      return <Step key={`adjustment-${i}`} tone="info" icon={CreditCard} title={<Named name={t('detail.adjustment')} tip="adjustment" />} amount={s.amount} text={dayHour(s.at)} />
    }
    if (s.kind === 'invoice') {
      if (!op.invoice) return pendingStep('invoice')
      return <Step key="invoice" tone="info" icon={FileText} title={<Term name="invoice" />} amount={op.invoice.amount} text={when(op.invoice.at)} />
    }
    if (!op.clearing) return pendingStep('charge')
    return (
      <Step
        key="charge"
        tone="info"
        icon={CreditCard}
        title={<Term name="charge" />}
        amount={op.clearing.amount}
        text={[when(op.clearing.at), op.clearing.deliveries > 1 && t('detail.twice')].filter(Boolean).join(' · ')}
      />
    )
  }

  return (
    <>
      <Heading
        id={op.id}
        about={[
          toVehicle(vehicle) ?? t('detail.noVehicle'),
          request && toDriver(request.driverId, driverName(model.data.assignments, request.driverId)),
          toCard(op.cardId, t('driver.card', { id: op.cardId })),
          toStation(op.siteId, model.look.sites.get(op.siteId)?.name),
          fleetName(op.fleetId),
        ]}
        badge={<StateBadge state={purchase.state} />}
      />
      <NextOne purchase={purchase} />
      <InFile purchase={purchase} />
      <div className={columns}>
        <div className="grid gap-4 max-xl:contents">
          <Card className="shadow-card">
            <h2 className="mb-4"><Named name={t('detail.path')} tip="path" /></h2>
            <ol>
              {pathOf(op).map(step)}
            </ol>
            {made && (
              <div className="mt-4 grid justify-items-start gap-2 border-t pt-4">
                {made.noLocation && <p className="text-[13px] text-subtle-foreground">{t('detail.noLocation')}</p>}
                <SimulatedNow purchase={purchase} request={made} />
              </div>
            )}
          </Card>
          <EvidenceCard evidence={evidenceOf(model, purchase, work.requests)} paid />
        </div>

        <div className="grid gap-4">
          <Card className="divide-y shadow-card">
            <div className="grid gap-2 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2><Named name={t('detail.papers')} tip="papers" /></h2>
                {solved(PAPERS) ? <Solved /> : <PapersBadge labels={labels} />}
              </div>
              <PapersText purchase={purchase} />
              <div className="empty:hidden"><AskReceipt purchase={purchase} /></div>
              <Resolve purchase={purchase} questions={PAPERS} />
            </div>
            <div className="grid gap-2 py-4 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2><Named name={t('detail.vehicle')} tip="whichVehicle" /></h2>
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
            {labels.card && labels.papers !== 'void' && (
              <div className="grid gap-2 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2><Named name={t('detail.card')} tip="whichCard" /></h2>
                  {solved(CARD) ? <Solved /> : <Badge tone="warning" icon={Eye}>{t('detail.cardOther')}</Badge>}
                </div>
                <p>
                  {labels.card.owners.length > 0 && request
                    ? t('detail.cardText.other', { driver: driverName(model.data.assignments, request.driverId), owners: list(labels.card.owners), card: op.cardId })
                    : t('detail.cardText.none', { card: op.cardId })}
                </p>
                <Resolve purchase={purchase} questions={CARD} />
              </div>
            )}
          </Card>
          {purchase.state !== 'void' && <Compare purchase={purchase} />}
          {made && <RequestAlerts request={made} />}
        </div>
      </div>
      <Dialog open={ticket} onClose={() => setTicket(false)} title={t('ticket.title')} closable>
        <Ticket op={op} plate={vehicle?.plate} />
      </Dialog>
    </>
  )
}

const PAPERS: Question[] = ['repeated-invoice', 'amount', 'shop']
const VEHICLE: Question[] = ['vehicle']
const CARD: Question[] = ['card']

function Solved() {
  const { t } = useTranslation()
  return <Badge tone="success" icon={Check}>{t('detail.resolved')}</Badge>
}

/** It's in a file of journal entries, or it was and came back to the list. */
function InFile({ purchase: { op, exported, state } }: { purchase: Purchase }) {
  const { t } = useTranslation()
  if (!exported) return null
  const now = state === 'exported'
  return (
    <Alert tone="info" title={t(now ? 'exports.inFile' : 'exports.before', { date: day(exported.at) })}>
      <p>{t(now ? 'exports.inFileText' : 'exports.beforeText', { file: exported.file })}</p>
      {now && <div className="mt-2"><GiveBack n={exported.n} id={op.id} /></div>}
    </Alert>
  )
}

/** After answering, the way to the next one of the same list, without going back to it. */
function NextOne({ purchase }: { purchase: Purchase }) {
  const { t } = useTranslation()
  const { model, work } = useApp()
  const from = returnPath(useRoute().query)
  const next = nextOne(model, purchase, work.receiptAsks)
  if (!next) return null
  // Both the next one and the last one come back to where the first was opened.
  const path = `admin/cargas/${encodeURIComponent(next.purchase.op.id)}${from ? `?${new URLSearchParams({ volver: from })}` : ''}`
  return (
    <a href={href(path)} className={cn(linkStyle, '-mt-3 justify-self-start')}>
      {t(next.list === 'review' ? 'detail.next' : 'detail.nextDocuments', { count: next.left })}
    </a>
  )
}

/** The charge next to what each document says, to compare them at a glance. */
function Compare({ purchase }: { purchase: Purchase }) {
  const { t } = useTranslation()
  const { work, setReviewed } = useApp()
  const { op } = purchase
  const reviewed = work.reviewed.includes(op.id)
  // Once every question was answered there is nothing left to mark.
  const answered = purchase.settled.answers.length > 0 && !purchase.settled.open.length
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
                op.receipt.liters != null && t('units.liters', { n: number(op.receipt.liters) }),
                op.receipt.plate ? t('detail.plate', { plate: op.receipt.plate }) : t('detail.noPlate'),
              ].filter(Boolean).join(' · ')
            : '',
        )}
        {row(t('detail.invoice'), op.invoice?.amount, '')}
      </dl>
      {!answered && <div className="grid justify-items-start gap-1.5">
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
      </div>}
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

function PapersBadge({ labels }: { labels: Purchase['labels'] }) {
  const { t } = useTranslation()
  const { papers, papersReasons } = labels
  // The amounts match: what is left is only who pays for what isn't fuel.
  if (papers === 'mismatch' && papersReasons.every((r) => r === 'shop')) {
    return <Badge tone="warning" icon={Eye}>{t('detail.withShop')}</Badge>
  }
  if (papers === 'mismatch' && papersReasons.every((r) => r === 'repeated-invoice')) {
    return <Badge tone="warning" icon={Eye}>{t('reason.repeated-invoice')}</Badge>
  }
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
  const shop = (op.receipt?.items ?? []).filter((i) => i.category && i.category !== 'fuel').map((i) => i.name)
  return (
    <>
      {labels.papersReasons.map((r) => (
        <p key={r}>
          {r === 'amount'
            ? text(labels.difference >= 0 ? 'amountMore' : 'amountLess', { amount: money(Math.abs(labels.difference)) })
            : text(r, { list: list(labels.sharedWith), amount: money(labels.shopAmount), what: list(shop) })}
        </p>
      ))}
      {shop.length > 0 && <Ticket op={op} />}
    </>
  )
}

function VehicleText({ purchase: { op, labels } }: { purchase: Purchase }) {
  const { t } = useTranslation()
  const { model, original } = useApp()
  const text = (key: string, values?: object) => t(`detail.vehicleText.${key}`, { ...values })
  // As it was in the files: if the Admin puts it back in use, what happened that day doesn't change.
  const vehicle = labels.vehicleId ? original.look.vehicles.get(labels.vehicleId) : undefined
  if (labels.vehicle === 'confirmed') {
    const { fuelNote } = labels
    return (
      <>
        <p>{text('confirmed')}</p>
        {fuelNote && <Alert tone="info">{text('fuelNote', { asked: word('fuel', fuelNote.asked), receipt: word('fuel', fuelNote.receipt) })}</Alert>}
      </>
    )
  }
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
    if (r === 'unclear-receipt') {
      return (
        <Alert key={r} tone="warning" title={text('unclear-receiptTitle')}>
          <p>{text(r, { receipt: op.receipt?.plate })}</p>
          {options.length > 0 && <p>{text('candidates', { list: options.join(` ${t('app.or')} `) })}</p>}
        </Alert>
      )
    }
    if (r === 'receipt-fuel') {
      return (
        <Alert key={r} tone="destructive" title={text('receipt-fuelTitle')}>
          <p>{text(r, { receipt: list(fuelItems(op).map((i) => i.name)), uses: word('fuel', vehicle?.fuel ?? '') })}</p>
        </Alert>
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

/** What the app answered on its own and, if there was one, what the Admin did after. */
function DecisionSteps({ request }: { request: NewRequest }) {
  const { t } = useTranslation()
  const of = (action: 'reject' | 'warn') => request.decision.findings.filter((f) => f.action === action)
  const [reasons, alerts] = [of('reject'), of('warn')]
  const rejected = reasons.length > 0
  return (
    <>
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
    </>
  )
}

function RequestAlerts({ request }: { request: NewRequest }) {
  const { t } = useTranslation()
  const { model } = useApp()
  // That it arrived late is already said in its own step.
  const alerts = request.decision.findings.filter((f) => f.action === 'warn' && f.code !== 'late-request')
  if (!alerts.length) return null
  return (
    <Card className="grid gap-3 shadow-card">
      <div>
        <h2><Named name={t('detail.alerts')} tip="alerts" /></h2>
        {request.decision.outcome !== 'rejected' && <p className="text-subtle-foreground">{t('detail.alertsText')}</p>}
      </div>
      <Findings findings={alerts} tone="warning" fleetId={model.look.cards.get(request.cardId)?.fleetId ?? ''} />
    </Card>
  )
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
          t('detail.newRequest'),
          toDriver(request.driverId, driverName(model.data.assignments, request.driverId)),
          toVehicle(vehicle),
          toCard(request.cardId, t('driver.card', { id: request.cardId })),
          toStation(request.siteId, site?.name),
          model.data.fleets.find((f) => f.id === fleetId)?.name ?? '',
        ]}
        badge={<RequestBadges request={request} />}
      />
      <div className={columns}>
        <div className="grid gap-4 max-xl:contents">
          <Card className="shadow-card">
            <h2 className="mb-4"><Named name={t('detail.path')} tip="path" /></h2>
            <ol>
              <Step
                tone="info"
                icon={Smartphone}
                title={<Named name={t('detail.request')} tip="request" />}
                amount={request.amount}
                text={[
                  dayHour(request.offline?.at ?? request.at),
                  word('channel', request.channel ?? 'app'),
                  site?.name ?? request.siteId,
                  t('detail.requestText', { liters: number(request.liters), fuel: word('fuel', request.fuel) }),
                  request.odometer != null && t('detail.odometer', { n: number(request.odometer, 0) }),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              >
                {request.offline && <p className="text-[13px] text-muted-foreground">{t('detail.lateTitle', { date: dayHour(request.at) })}</p>}
              </Step>
              <DecisionSteps request={request} />
              {payable && (
                <Step tone="neutral" icon={Clock} title={t('detail.docs')} text={t('detail.pending')}>
                  <Simulate request={request} />
                </Step>
              )}
            </ol>
            {request.noLocation && <p className="mt-4 border-t pt-3 text-[13px] text-subtle-foreground">{t('detail.noLocation')}</p>}
          </Card>
          <EvidenceCard evidence={evidenceOfRequest(model, request, work.requests)} paid={false} />
        </div>
        <div className="grid gap-4">
          {(stage === 'asked' || stage === 'rejected') && admitsException(request.decision) && <Exception request={request} />}
          {rejected && (
            <Card className="grid gap-3 shadow-card">
              <h2><Named name={t('detail.rejectReason')} tip="rejectReason" /></h2>
              <Findings findings={reasons} tone="destructive" fleetId={fleetId} />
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
          <RequestAlerts request={request} />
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
      <h2><Named name={t('exception.title')} tip="exception" /></h2>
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
