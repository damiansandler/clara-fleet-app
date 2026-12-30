import { Check, Download, Undo2 } from 'lucide-react'
import { type ReactNode, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp, type View } from '@/app-state'
import { type Account, ACCOUNTS, entries, entriesCsv, type EntryLine } from '@/closing/entries'
import { claims } from '@/closing/claims'
import { nextNumber, standing } from '@/closing/exports'
import { closingLists, daysWaiting, notesOf, waitsFor } from '@/closing/pending'
import { Actions, Alert, Badge, Button, Card, Dialog, InfoTip, linkStyle, LinkButton, Plate, Simulated } from '@/components/ui'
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
  const { model, view } = useApp()
  const lists = useMemo(() => closingLists(model, view.period), [model, view.period])
  return (
    <Layout section="closing">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex-[1_1_300px]">
          <SectionTitle of="closing" />
          <p className="text-subtle-foreground">{t('closing.intro')}</p>
        </div>
        <PeriodPicker />
      </div>
      <Ready purchases={lists.ready} outside={lists.readyOutside} />
      <History />
      <ToClaim />
      <Pending title={t('dashboard.review')} text={t('closing.reviewText')} purchases={lists.review} filter="review" />
      <Pending title={t('dashboard.documents')} text={t('closing.documentsText')} purchases={lists.waiting.filter((p) => waitsFor(p) === 'documents')} filter="documents" />
      <Pending title={t('closing.charge')} text={t('closing.chargeText')} purchases={lists.waiting.filter((p) => waitsFor(p) === 'charge')} filter="charge" />
    </Layout>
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
    <Card className="grid gap-4 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex-[1_1_280px]">
          <h2>{t('closing.ready')}</h2>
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
      {count > 0 && <p className="-mt-1">{t('closing.what', { count, n: number(count) })}</p>}
      {purchases.length === 0 ? (
        outside > 0 ? <NoData title={t('closing.readyNone')} /> : <p>{t('closing.readyNone')}</p>
      ) : (
        <div className="grid gap-x-10 gap-y-4 md:grid-cols-[auto_minmax(0,1fr)]">
          <div className="grid content-start gap-1 tabular-nums">
            <span className="text-[28px]/[34px] font-bold">{number(purchases.length)}</span>
            <b className="text-[15px] font-semibold">{money(total(purchases))}</b>
          </div>
          <div>
            <dl className="tabular-nums md:-mt-2">
              {sums.map((s) => (
                <div key={s.account} className={cn(row, 'first:border-t-0')}>
                  <dt>
                    {account(s)} <span className="text-[13px] text-subtle-foreground">{ACCOUNTS[s.account]}</span>
                  </dt>
                  <dd className="whitespace-nowrap">{money(s.amount)}</dd>
                </div>
              ))}
              <div className={cn(row, 'font-semibold')}>
                <dt>{t('closing.sum')}</dt>
                <dd>{money(total(lines) + 0)}</dd>
              </div>
            </dl>
            <p className="text-[13px] text-subtle-foreground">{t('closing.accountsNote')}</p>
          </div>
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
  const cell = 'md:px-3 md:py-2.5'
  return (
    <section className="grid gap-3">
      <div>
        <h2>{t('exports.title')}</h2>
        <p className="text-subtle-foreground">{t('exports.text')}</p>
      </div>
      <table className="w-full border-collapse max-md:block">
        <thead className="max-md:hidden">
          <tr className="border-b text-left text-xs text-muted-foreground">
            <th className="p-3 font-semibold">{t('exports.file')}</th>
            <th className="p-3 text-right font-semibold">{t('exports.count')}</th>
            <th className="p-3 text-right font-semibold">{t('purchases.amount')}</th>
            <th className="p-3"><span className="sr-only">{t('exports.actions')}</span></th>
          </tr>
        </thead>
        <tbody className="max-md:grid max-md:gap-2">
          {[...work.exports].reverse().map((e) => {
            const left = standing(e).length
            return (
              <tr
                key={e.n}
                className="max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-3 max-md:gap-y-1.5 max-md:rounded-xl max-md:border max-md:px-4 max-md:py-3.5 md:border-b"
              >
                <td className={cn(cell, 'max-md:col-span-2')}>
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
                <td className={cn(cell, 'whitespace-nowrap tabular-nums md:text-right')}>
                  {number(e.count)} <span className="md:sr-only">{t('exports.fillUps', { count: e.count })}</span>
                </td>
                <td className={cn(cell, 'text-right font-semibold whitespace-nowrap tabular-nums')}>{money(e.amount)}</td>
                <td className={cn(cell, 'max-md:col-span-2')}>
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
      <div role="status" className="empty:hidden">{failed && <Alert tone="warning" title={t('reports.notSaved')} />}</div>
    </section>
  )
}

/** What the station still owes. The entries are already booked: this is so that no claim gets forgotten. */
function ToClaim() {
  const { t } = useTranslation()
  const { model, work, setRefunded } = useApp()
  const all = useMemo(() => claims(model, work.refunds), [model, work.refunds])
  if (!all.length) return null
  const open = all.filter((c) => !c.returned)
  const cell = 'md:px-3 md:py-2.5'
  return (
    <section className="grid gap-3">
      <div>
        <h2>
          {t('claims.title')} <span className="tabular-nums">{number(open.length)}</span>
          {open.length > 0 && <span className="font-normal text-subtle-foreground"> · {money(total(open))}</span>}
        </h2>
        <p className="text-subtle-foreground">{t('claims.text')}</p>
      </div>
      <table className="w-full border-collapse max-md:block">
        <thead className="max-md:hidden">
          <tr className="border-b text-left text-xs text-muted-foreground">
            <th className="p-3 font-semibold">{t('purchases.purchase')}</th>
            <th className="p-3 font-semibold">{t('fleet.station')}</th>
            <th className="p-3 font-semibold">{t('claims.pending')}</th>
            <th className="p-3 text-right font-semibold">{t('purchases.amount')}</th>
            <th className="p-3"><span className="sr-only">{t('claims.returned')}</span></th>
          </tr>
        </thead>
        <tbody className="max-md:grid max-md:gap-2">
          {all.map(({ purchase: { op }, amount, days, returned }) => (
            <tr
              key={op.id}
              className="max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-3 max-md:gap-y-1.5 max-md:rounded-xl max-md:border max-md:px-4 max-md:py-3.5 md:border-b"
            >
              <td className={cell}>
                <a href={href(withReturn(`admin/cargas/${encodeURIComponent(op.id)}`))} className={linkStyle}>{requestName(op.id)}</a>{' '}
                <span className="text-[13px] text-subtle-foreground tabular-nums">{day(op.at)}</span>
              </td>
              <td className={cn(cell, 'max-md:order-3')}>
                <a href={href(withReturn(`admin/estaciones/${encodeURIComponent(op.siteId)}`))} className={linkStyle}>
                  {model.look.sites.get(op.siteId)?.name ?? op.siteId}
                </a>
              </td>
              <td className={cn(cell, 'whitespace-nowrap tabular-nums max-md:order-4 max-md:text-right')}>
                {returned ? (
                  <Badge tone="success" icon={Check}>{t('claims.done')}</Badge>
                ) : days ? (
                  t('closing.days', { count: days, n: number(days) })
                ) : (
                  t('closing.today')
                )}
              </td>
              <td className={cn(cell, 'text-right font-semibold whitespace-nowrap tabular-nums')}>{money(amount)}</td>
              <td className={cn(cell, 'text-right max-md:order-5 max-md:col-span-2 max-md:text-left')}>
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
    </section>
  )
}

/** What stops the closing, with the oldest first. The period doesn't hide any of it. */
function Pending({ title, text, purchases, filter }: { title: string; text: ReactNode; purchases: Purchase[]; filter: View['state'] }) {
  const { t } = useTranslation()
  const { model, setView } = useApp()
  const shown = purchases.slice(0, FIRST)
  const cell = 'md:px-3 md:py-2.5'
  return (
    <section className="grid gap-3">
      <div>
        <h2>
          {title} <span className="tabular-nums">{number(purchases.length)}</span>
          {purchases.length > 0 && <span className="font-normal text-subtle-foreground"> · {money(total(purchases))}</span>}
        </h2>
        <p className="text-subtle-foreground">
          {text} {t('closing.always')}
        </p>
      </div>
      {purchases.length === 0 ? (
        <p>{t('closing.none')}</p>
      ) : (
        <table className="w-full border-collapse max-md:block">
          <thead className="max-md:hidden">
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th className="p-3 font-semibold">{t('purchases.purchase')}</th>
              <th className="p-3 font-semibold">{t('fleet.vehicle')}</th>
              <th className="p-3 font-semibold">{t('why.label')}</th>
              <th className="px-3 py-1 font-semibold">
                <span className="flex items-center">
                  {t('closing.waitingFor')}
                  <InfoTip what={t('closing.waitingFor')}>{t('closing.waitingInfo', { date: longDate(model.closing) })}</InfoTip>
                </span>
              </th>
              <th className="p-3 text-right font-semibold">{t('purchases.amount')}</th>
            </tr>
          </thead>
          <tbody className="max-md:grid max-md:gap-2">
            {shown.map((p) => {
              const path = `admin/cargas/${encodeURIComponent(p.op.id)}`
              const vehicle = p.settled.vehicleId ? model.look.vehicles.get(p.settled.vehicleId) : null
              const days = daysWaiting(p.op.at, model.closing)
              return (
                <tr
                  key={p.op.id}
                  onClick={() => go(path)}
                  className="cursor-pointer hover:bg-accent max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-3 max-md:gap-y-1.5 max-md:rounded-xl max-md:border max-md:px-4 max-md:py-3.5 md:border-b"
                >
                  <td className={cell}>
                    <a href={href(path)} className={linkStyle} onClick={(e) => e.stopPropagation()}>
                      {requestName(p.op.id)}
                    </a>{' '}
                    <span className="text-[13px] text-subtle-foreground tabular-nums">{day(p.op.at)}</span>
                  </td>
                  <td className={cn(cell, 'max-md:order-3')}>
                    {vehicle ? <Plate>{vehicle.plate}</Plate> : <span className="text-subtle-foreground">{t('detail.noVehicle')}</span>}
                  </td>
                  <td className={cn(cell, 'max-md:order-5 max-md:col-span-2')}>
                    {notesOf(p).map((r) => t(`reason.${r}`)).join('. ')}
                    {filter === 'documents' && <div className="mt-1.5"><AskReceipt purchase={p} /></div>}
                  </td>
                  <td className={cn(cell, 'whitespace-nowrap tabular-nums max-md:order-4 max-md:text-right')}>
                    {days ? t('closing.days', { count: days, n: number(days) }) : t('closing.today')}
                  </td>
                  <td className={cn(cell, 'text-right font-semibold whitespace-nowrap tabular-nums')}>{money(p.amount)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
      {purchases.length > shown.length && (
        <LinkButton className="justify-self-start" 
          onClick={() => {
            setView({ state: filter, reason: '', fleetId: '' })
            go('admin/cargas')
          }}
        >
          {t('closing.seeAll', { n: number(purchases.length) })}
        </LinkButton>
      )}
    </section>
  )
}
