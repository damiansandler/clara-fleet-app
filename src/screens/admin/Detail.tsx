import { Ban, Check, Clock, CreditCard, Eye, FileText, type LucideIcon, Minus, Smartphone, TriangleAlert } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { findingText, findingTitle } from '@/components/finding-text'
import { Alert, Badge, Card, InfoTip, linkStyle, LinkButton, Simulated, type Tone } from '@/components/ui'
import type { Purchase } from '@/data/model'
import { cn } from '@/lib/cn'
import { day, dayHour, list, money, number, word } from '@/lib/format'
import { href } from '@/lib/router'
import type { Finding } from '@/rules/decide'
import type { NewRequest } from '@/rules/new-request'
import { Layout } from './Layout'
import { LimitDialog } from './LimitDialog'
import { DecisionBadge, StateBadge } from '@/components/state-badge'
import { driverName } from './Purchases'

export function Detail({ id }: { id: string }) {
  const { t } = useTranslation()
  const { model, work } = useApp()
  const request = work.requests.find((r) => r.id === id)
  const purchase = model.byId.get(id)
  return (
    <Layout section="purchases">
      <a href={href('admin/cargas')} className={cn(linkStyle, 'justify-self-start')}>
        {t('detail.back')}
      </a>
      {request ? <NewDetail request={request} /> : purchase ? <HistoryDetail purchase={purchase} /> : <p>{t('detail.missing')}</p>}
    </Layout>
  )
}

const Heading = ({ id, about, badge }: { id: string; about: string[]; badge: ReactNode }) => (
  <div className="-mt-5 flex flex-wrap items-start justify-between gap-3">
    <div>
      <h1 tabIndex={-1}>{id}</h1>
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
  const vehicle = labels.vehicleId ? model.look.vehicles.get(labels.vehicleId) : undefined
  const fleetName = (id: string) => model.data.fleets.find((f) => f.id === id)?.name ?? id
  const request = op.request
  const late = request && op.authorization && Date.parse(request.availableAt) > Date.parse(op.authorization.at)

  // Whether there was a request is already said in its own step.
  const facts = purchase.review.findings.filter((f) => f.code !== 'no-request' && f.code !== 'late-request')
  const lead = op.reversal ? t('detail.cancelledAfter') : op.clearing ? t('detail.paidAnyway') : t('detail.approvedAnyway')
  const declined = op.authorization && !op.authorization.approved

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

        <Card className="divide-y shadow-card">
          <div className="grid gap-2 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2>{t('detail.papers')}</h2>
              <PapersBadge papers={labels.papers} />
            </div>
            <PapersText purchase={purchase} />
          </div>
          <div className="grid gap-2 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2>{t('detail.vehicle')}</h2>
              {labels.vehicle === 'confirmed' ? (
                <Badge tone="success" icon={Check}>{t('detail.confirmed')}</Badge>
              ) : (
                <Badge tone="warning" icon={Eye}>{t('detail.doubt')}</Badge>
              )}
            </div>
            <VehicleText purchase={purchase} />
            {vehicle && vehicle.fleetId !== op.fleetId && (
              <p className="text-subtle-foreground">{t('detail.otherFleet', { fleet: fleetName(vehicle.fleetId) })}</p>
            )}
          </div>
        </Card>
      </div>
    </>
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

  return (
    <>
      <Heading
        id={request.id}
        about={[
          t('detail.newOf', { driver: driverName(model.data.assignments, request.driverId) }),
          vehicle ? `${vehicle.model} ${vehicle.plate}` : '',
          model.data.fleets.find((f) => f.id === fleetId)?.name ?? '',
        ]}
        badge={<DecisionBadge rejected={request.decision.outcome === 'rejected'} />}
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
            {!rejected && (
              <Step tone="neutral" icon={Clock} title={t('detail.docs')}>
                <Simulated>{t('detail.docsNew')}</Simulated>
              </Step>
            )}
          </ol>
        </Card>
        <div className="grid gap-4">
          {rejected && (
            <Card className="grid gap-3 shadow-card">
              <h2>{t('detail.rejectReason')}</h2>
              <Findings findings={reasons} tone="destructive" fleetId={fleetId} from={request.id} />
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
