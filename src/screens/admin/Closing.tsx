import { Check, CreditCard, Download, Eye, FileClock, HandCoins, type LucideIcon, Undo2 } from 'lucide-react'
import { type ReactNode, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { type Account, ACCOUNTS, entries, entriesCsv, type EntryLine } from '@/closing/entries'
import { claims } from '@/closing/claims'
import { nextNumber, standing } from '@/closing/exports'
import { closingLists, daysWaiting, notesOf, waitsFor } from '@/closing/pending'
import { CELL, Frame, HEAD, ROW, TABLE, TH } from '@/components/Frame'
import { Named, PressCard, type Tip } from '@/components/Tip'
import { Actions, Alert, Badge, Button, Card, Dialog, InfoTip, linkStyle, LinkButton, Plate, Simulated, type Tone, TONES } from '@/components/ui'
import type { Purchase } from '@/data/model'
import { round2 } from '@/data/operations'
import { cn } from '@/lib/cn'
import { day, dayHour, longDate, money, number, requestName } from '@/lib/format'
import { go, href, withReturn } from '@/lib/router'
import { saveFile } from '@/lib/save-file'
import { AskReceipt } from './AskReceipt'
import { GiveBack } from './GiveBack'
import { SectionTitle } from './Kind'
import { Layout } from './Layout'
import { NoData } from './NoData'
import { PeriodPicker } from './PeriodPicker'

const FIRST = 5
const total = (list: { amount: number }[]) => round2(list.reduce((s, x) => s + x.amount, 0))

export function Closing() {
  const { t } = useTranslation()
  const { model, view, work } = useApp()
  const lists = useMemo(() => closingLists(model, view.period), [model, view.period])
  const documents = lists.waiting.filter((p) => waitsFor(p) === 'documents')
  const charge = lists.waiting.filter((p) => waitsFor(p) === 'charge')
  const owed = useMemo(() => claims(model, work.refunds).filter((c) => !c.returned), [model, work.refunds])
  const tiles: TileProps[] = [
    { to: 'ready', tip: 'ready', icon: Check, tone: 'success', name: t('closing.ready'), list: lists.ready },
    { to: 'review', tip: 'review', icon: Eye, tone: 'warning', name: t('dashboard.review'), list: lists.review },
    { to: 'documents', tip: 'documents', icon: FileClock, tone: 'info', name: t('dashboard.documents'), list: documents },
    { to: 'charge', tip: 'charge', icon: CreditCard, tone: 'info', name: t('closing.charge'), list: charge },
    ...(owed.length ? [{ to: 'claim', tip: 'claim', icon: HandCoins, tone: 'neutral', name: t('claims.title'), list: owed } as const] : []),
  ]
  return (
    <Layout section="closing">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex-[1_1_300px]">
          <SectionTitle of="closing" />
          <p className="text-subtle-foreground">{t('closing.intro')}</p>
        </div>
        <PeriodPicker />
      </div>
      <div className={cn('grid grid-cols-2 gap-3', tiles.length > 4 ? 'lg:grid-cols-5' : 'lg:grid-cols-4')}>
        {tiles.map((x) => <Tile key={x.to} {...x} />)}
      </div>
      <Ready purchases={lists.ready} outside={lists.readyOutside} />
      <Pending id="review" title={t('dashboard.review')} text={t('closing.reviewText')} purchases={lists.review} />
      <Pending id="documents" title={t('dashboard.documents')} text={t('closing.documentsText')} purchases={documents} />
      <Pending id="charge" title={t('closing.charge')} text={t('closing.chargeText')} purchases={charge} />
      <ToClaim />
      <History />
    </Layout>
  )
}

interface TileProps {
  to: string
  tip: Tip
  icon: LucideIcon
  tone: Tone
  name: string
  list: { amount: number }[]
}

/** How many there are and for how much. It leads to its list, further down. */
function Tile({ to, tip, icon: Icon, tone, name, list }: TileProps) {
  return (
    <PressCard
      name={name}
      tip={tip}
      icon={<span className={cn('grid size-7 shrink-0 place-items-center rounded-md', TONES[tone])}><Icon className="size-4" strokeWidth={1.75} aria-hidden /></span>}
      onClick={() => {
        const section = document.getElementById(to)
        section?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        section?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true })
      }}
      className="grid grid-cols-1 content-between gap-2 px-4 py-3 text-[13px] max-md:px-3 font-medium shadow-card"
    >
      <span className="flex flex-wrap items-baseline gap-x-2.5 text-[15px] max-md:gap-x-2 max-md:text-sm">
        <span className="text-2xl font-bold">{number(list.length)}</span>
        <span className="font-semibold text-muted-foreground">{money(total(list))}</span>
      </span>
    </PressCard>
  )
}

function Ready({ purchases, outside }: { purchases: Purchase[]; outside: number }) {
  const { t } = useTranslation()
  const { model, view, work, addExport } = useApp()
  const [seeing, setSeeing] = useState(false)
  const [saved, setSaved] = useState<{ ok: boolean; file: string; count: number } | null>(null)
  const lines = useMemo(() => entries(model, view.period), [model, view.period])
  const account = (l: Pick<EntryLine, 'account'>) => t(`closing.accounts.${l.account}`)
  const csv = () =>
    entriesCsv(lines, {
      columns: t('closing.columns', { returnObjects: true }) as string[],
      id: requestName,
      account: (l) => (l.adjustment ? t('closing.adjustment', { account: account(l) }) : account(l)),
    })
  const file = `${t('closing.file')}_${view.period.from}_${view.period.to}_${nextNumber(work.exports)}.csv`
  const count = purchases.length
  const again = purchases.filter((p) => p.exported).length
  // Only what was really downloaded leaves the list.
  const save = async () => {
    const text = csv()
    const ok = await saveFile(file, text)
    setSaved({ ok, file, count })
    if (ok) addExport(file, text)
  }
  const sums = (Object.keys(ACCOUNTS) as Account[]).flatMap((a) => {
    const own = lines.filter((l) => l.account === a)
    return own.length ? [{ account: a, amount: total(own) }] : []
  })
  const row = 'flex justify-between gap-4 border-t py-2'
  return (
    <Card id="ready" className="grid scroll-mt-4 gap-4 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex-[1_1_280px]">
          <h2 tabIndex={-1}><Named name={t('closing.ready')} tip="ready" /></h2>
          <p className="text-subtle-foreground">{t('closing.readyText')}</p>
        </div>
        {purchases.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <LinkButton onClick={() => setSeeing(true)}>{t('closing.see')}</LinkButton>
            <Button onClick={save}>
              <Download className="size-[18px]" strokeWidth={1.5} aria-hidden />
              {t('closing.download')}
            </Button>
          </div>
        )}
      </div>
      {count > 0 && <p className="-mt-1"><Named name={t('closing.what', { count, n: number(count) })} tip="entries" /></p>}
      {purchases.length === 0 ? (
        outside > 0 ? <NoData title={t('closing.readyNone')} /> : <p>{t('closing.readyNone')}</p>
      ) : (
        <div>
          <dl className="tabular-nums md:-mt-2">
            {sums.map((s) => (
              <div key={s.account} className={cn(row, 'first:border-t-0')}>
                <dt>
                  <Named name={account(s)} tip={`account-${s.account}`} /> <span className="text-[13px] text-subtle-foreground">{ACCOUNTS[s.account]}</span>
                </dt>
                <dd className="whitespace-nowrap">{money(s.amount)}</dd>
              </div>
            ))}
            <div className={cn(row, 'font-semibold')}>
              <dt><Named name={t('closing.sum')} tip="entriesSum" /></dt>
              <dd>{money(total(lines) + 0)}</dd>
            </div>
          </dl>
          <p className="text-[13px] text-subtle-foreground">{t('closing.accountsNote')}</p>
        </div>
      )}
      <div role="status" className="grid gap-3 empty:hidden">
        {saved?.ok && (
          <p className="flex items-start gap-1.5 text-success">
            <Check className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span className="min-w-0 break-words">{t('closing.saved', { file: saved.file, count: saved.count, n: number(saved.count) })}</span>
          </p>
        )}
        {saved && !saved.ok && <Alert tone="warning" title={t('closing.notSaved')} />}
      </div>
      {again > 0 && <Alert tone="warning" title={t('exports.again', { count: again, n: number(again) })} />}
      {outside > 0 && <Alert tone="info" title={t('closing.outside', { count: outside, n: number(outside) })} />}
      {purchases.length > 0 && <Simulated>{t('closing.simulated')}</Simulated>}
      <Dialog open={seeing} onClose={() => setSeeing(false)} title={file} closable>
        {seeing && <Preview text={csv()} lines={lines.length} />}
      </Dialog>
    </Card>
  )
}

/** The whole file, to read it or to copy it where a download isn't allowed. */
function Preview({ text, lines }: { text: string; lines: number }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState<boolean | null>(null)
  return (
    <>
      <p className="text-subtle-foreground">{t('closing.preview', { count: lines, n: number(lines) })}</p>
      <textarea
        readOnly
        aria-label={t('closing.see')}
        value={text}
        wrap="off"
        className="h-80 w-full resize-none rounded-md border bg-muted p-3 font-mono text-xs"
      />
      <Actions>
        <span role="status" className="self-center text-[13px]">
          {copied != null && t(copied ? 'closing.copied' : 'closing.notCopied')}
        </span>
        <Button
          variant="secondary"
          onClick={() => navigator.clipboard?.writeText(text).then(() => setCopied(true), () => setCopied(false)) ?? setCopied(false)}
        >
          {t('closing.copy')}
        </Button>
      </Actions>
    </>
  )
}

/** The files already downloaded, from the last one. Each can be downloaded again, just as it was. */
function History() {
  const { t } = useTranslation()
  const { work } = useApp()
  const [failed, setFailed] = useState(false)
  if (!work.exports.length) return null
  return (
    <Frame
      id="history"
      title={<Named name={t('exports.title')} tip="history" />}
      text={t('exports.text')}
      foot={failed && <div role="status"><Alert tone="warning" title={t('reports.notSaved')} /></div>}
    >
      <table className={TABLE}>
        <thead className="max-md:hidden">
          <tr className={HEAD}>
            <th className={TH}>{t('exports.file')}</th>
            <th className={cn(TH, 'text-right')}>{t('exports.count')}</th>
            <th className={cn(TH, 'text-right')}>{t('purchases.amount')}</th>
            <th className={TH}><span className="sr-only">{t('exports.actions')}</span></th>
          </tr>
        </thead>
        <tbody className="max-md:block">
          {[...work.exports].reverse().map((e) => {
            const left = standing(e).length
            return (
              <tr
                key={e.n}
                className={cn(ROW, 'max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-3 max-md:gap-y-1.5')}
              >
                <td className={cn(CELL, 'max-md:col-span-2')}>
                  <b className="font-semibold break-all">{e.file}</b>
                  <div className="text-[13px] text-subtle-foreground tabular-nums">
                    {t('exports.by', { date: dayHour(e.at), who: t('bar.admin') })}
                  </div>
                  {e.returned.length > 0 && (
                    <div className="mt-1">
                      <Badge tone="neutral" icon={Undo2}>
                        {left ? t('exports.some', { count: e.returned.length, n: number(e.returned.length) }) : t('exports.all')}
                      </Badge>
                    </div>
                  )}
                </td>
                <td className={cn(CELL, 'whitespace-nowrap tabular-nums md:text-right')}>
                  {number(e.count)} <span className="md:sr-only">{t('exports.fillUps', { count: e.count })}</span>
                </td>
                <td className={cn(CELL, 'text-right font-semibold whitespace-nowrap tabular-nums')}>{money(e.amount)}</td>
                <td className={cn(CELL, 'max-md:col-span-2')}>
                  <div className="flex flex-wrap items-center gap-2 md:justify-end">
                    <Button
                      variant="secondary"
                      size="small"
                      aria-label={`${t('exports.download')}: ${t('exports.number', { n: e.n })}`}
                      onClick={async () => setFailed(!(await saveFile(e.file, e.text)))}
                    >
                      {t('exports.download')}
                    </Button>
                    {left > 0 && <GiveBack n={e.n} count={left} />}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </Frame>
  )
}

/** What the station still owes. The entries are already booked: this is so that no claim gets forgotten. */
function ToClaim() {
  const { t } = useTranslation()
  const { model, work, setRefunded } = useApp()
  const all = useMemo(() => claims(model, work.refunds), [model, work.refunds])
  if (!all.length) return null
  const open = all.filter((c) => !c.returned)
  return (
    <Frame id="claim" title={<Named name={t('claims.title')} tip="claim" />} text={t('claims.text')} aside={<Sum list={open} />}>
      <table className={TABLE}>
        <thead className="max-md:hidden">
          <tr className={HEAD}>
            <th className={TH}>{t('purchases.purchase')}</th>
            <th className={TH}>{t('fleet.station')}</th>
            <th className={TH}><Named name={t('claims.pending')} tip="claimPending" /></th>
            <th className={cn(TH, 'text-right')}>{t('purchases.amount')}</th>
            <th className={TH}><span className="sr-only">{t('claims.returned')}</span></th>
          </tr>
        </thead>
        <tbody className="max-md:block">
          {all.map(({ purchase: { op }, amount, days, returned }) => (
            <tr
              key={op.id}
              className={cn(ROW, 'max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-3 max-md:gap-y-1.5')}
            >
              <td className={CELL}>
                <a href={href(withReturn(`admin/cargas/${encodeURIComponent(op.id)}`))} className={linkStyle}>{requestName(op.id)}</a>{' '}
                <span className="text-[13px] text-subtle-foreground tabular-nums">{day(op.at)}</span>
              </td>
              <td className={cn(CELL, 'max-md:order-3')}>
                <a href={href(withReturn(`admin/estaciones/${encodeURIComponent(op.siteId)}`))} className={linkStyle}>
                  {model.look.sites.get(op.siteId)?.name ?? op.siteId}
                </a>
              </td>
              <td className={cn(CELL, 'whitespace-nowrap tabular-nums max-md:order-4 max-md:text-right')}>
                {returned ? (
                  <Badge tone="success" icon={Check}>{t('claims.done')}</Badge>
                ) : days ? (
                  t('closing.days', { count: days, n: number(days) })
                ) : (
                  t('closing.today')
                )}
              </td>
              <td className={cn(CELL, 'text-right font-semibold whitespace-nowrap tabular-nums')}>{money(amount)}</td>
              <td className={cn(CELL, 'text-right max-md:order-5 max-md:col-span-2 max-md:text-left')}>
                <Button
                  variant="secondary"
                  size="small"
                  aria-label={`${t(returned ? 'claims.undo' : 'claims.returned')}: ${requestName(op.id)}`}
                  onClick={() => setRefunded(op.id, !returned)}
                >
                  {t(returned ? 'claims.undo' : 'claims.returned')}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Frame>
  )
}

/** How many a list has and for how much, at the end of its title. */
const Sum = ({ list }: { list: { amount: number }[] }) => (
  <span className="flex items-baseline gap-2 tabular-nums">
    <b className="text-lg font-bold">{number(list.length)}</b>
    <span className="font-semibold text-muted-foreground">{money(total(list))}</span>
  </span>
)

/** What stops the closing, with the oldest first. The period doesn't hide any of it. */
function Pending({ id, title, text, purchases }: { id: 'review' | 'documents' | 'charge'; title: string; text: ReactNode; purchases: Purchase[] }) {
  const { t } = useTranslation()
  const { model, setView } = useApp()
  const shown = purchases.slice(0, FIRST)
  return (
    <Frame
      id={id}
      title={<Named name={title} tip={id} />}
      text={<>{text} {t('closing.always')}</>}
      aside={<Sum list={purchases} />}
      foot={purchases.length > shown.length && (
        <LinkButton
          onClick={() => {
            setView({ state: id, reason: '', fleetId: '' })
            go('admin/cargas')
          }}
        >
          {t('closing.seeAll', { n: number(purchases.length) })}
        </LinkButton>
      )}
    >
      {purchases.length === 0 ? (
        <p className="px-4 py-3">{t('closing.none')}</p>
      ) : (
        <table className={TABLE}>
          <thead className="max-md:hidden">
            <tr className={HEAD}>
              <th className={TH}>{t('purchases.purchase')}</th>
              <th className={TH}>{t('fleet.vehicle')}</th>
              <th className={TH}><Named name={t('why.label')} tip="why" /></th>
              <th className={TH}>
                <span className="flex items-center">
                  {t('closing.waitingFor')}
                  <InfoTip what={t('closing.waitingFor')}>{t('closing.waitingInfo', { date: longDate(model.closing) })}</InfoTip>
                </span>
              </th>
              <th className={cn(TH, 'text-right')}>{t('purchases.amount')}</th>
              {id === 'documents' && <th className={TH}><span className="sr-only">{t('exports.actions')}</span></th>}
            </tr>
          </thead>
          <tbody className="max-md:block">
            {shown.map((p) => {
              const path = withReturn(`admin/cargas/${encodeURIComponent(p.op.id)}`)
              const vehicle = p.settled.vehicleId ? model.look.vehicles.get(p.settled.vehicleId) : null
              const days = daysWaiting(p.op.at, model.closing)
              return (
                <tr
                  key={p.op.id}
                  onClick={() => go(path)}
                  className={cn(ROW, 'cursor-pointer hover:bg-accent max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-3 max-md:gap-y-1.5')}
                >
                  <td className={CELL}>
                    <a href={href(path)} className={linkStyle} onClick={(e) => e.stopPropagation()}>
                      {requestName(p.op.id)}
                    </a>{' '}
                    <span className="text-[13px] text-subtle-foreground tabular-nums">{day(p.op.at)}</span>
                  </td>
                  <td className={cn(CELL, 'max-md:order-3')}>
                    {vehicle ? <Plate>{vehicle.plate}</Plate> : <span className="text-subtle-foreground">{t('detail.noVehicle')}</span>}
                  </td>
                  <td className={cn(CELL, 'max-md:order-5 max-md:col-span-2')}>
                    {notesOf(p).map((r) => t(`reason.${r}`)).join('. ')}
                  </td>
                  <td className={cn(CELL, 'whitespace-nowrap tabular-nums max-md:order-4 max-md:text-right')}>
                    {days ? t('closing.days', { count: days, n: number(days) }) : t('closing.today')}
                  </td>
                  <td className={cn(CELL, 'text-right font-semibold whitespace-nowrap tabular-nums')}>{money(p.amount)}</td>
                  {id === 'documents' && <td className={cn(CELL, 'max-md:order-6 max-md:col-span-2 md:text-right')}><AskReceipt purchase={p} /></td>}
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </Frame>
  )
}
