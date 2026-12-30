import { Database, TriangleAlert } from 'lucide-react'
import { type ReactNode, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { CopyRequest } from '@/components/CopyRequest'
import { Actions, Alert, Button, Dialog } from '@/components/ui'
import { buildModel, type Model } from '@/data/model'
import { netCharge } from '@/data/operations'
import { FILE_NAMES, readFiles, type SkippedRows, type ReadProblem, type ReadResult } from '@/data/read-files'
import { openChosen } from '@/data/sample'
import { extraFiles, type Unknown } from '@/data/unknown'
import { ZipError, type ZipProblem } from '@/data/unzip'
import { cn } from '@/lib/cn'
import { dateRange, list, number } from '@/lib/format'
import { track } from '@/lib/track'

type Good = Extract<ReadResult, { ok: true }>
type Step =
  | { name: 'choose' }
  | { name: 'reading' }
  | { name: 'bad'; problems: ReadProblem[] | null; zip?: ZipProblem }
  | { name: 'confirm'; result: Good; model: Model }
  | { name: 'done'; result: Good; model: Model }

export function UploadDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const { replaceData } = useApp()
  const [step, setStep] = useState<Step>({ name: 'choose' })
  const zip = useRef<HTMLInputElement>(null)
  const loose = useRef<HTMLInputElement>(null)

  const close = () => {
    onClose()
    setStep({ name: 'choose' })
  }
  const read = async (input: HTMLInputElement) => {
    const chosen = [...(input.files ?? [])]
    input.value = '' // so choosing the same file again works
    if (!chosen.length) return
    setStep({ name: 'reading' })
    try {
      const { files, names } = await openChosen(chosen)
      const result = readFiles(files)
      // The new data is worked out before touching the current one. If something fails, nothing changed.
      if (result.ok) {
        result.unknown.push(...extraFiles(names, FILE_NAMES))
        setStep({ name: 'confirm', result, model: buildModel(result.dataset) })
      } else {
        track('Data Uploaded', { result: 'rejected', problem: result.problems[0]?.kind })
        setStep({ name: 'bad', problems: result.problems })
      }
    } catch (error) {
      track('Data Uploaded', { result: 'rejected', problem: error instanceof ZipError ? error.problem : 'unreadable' })
      setStep({ name: 'bad', problems: null, zip: error instanceof ZipError ? error.problem : undefined })
    }
  }

  const titles: Record<Step['name'], string> = {
    choose: 'upload.title',
    reading: 'upload.title',
    bad: 'upload.badTitle',
    confirm: 'upload.replaceTitle',
    done: 'upload.okTitle',
  }
  const picker = (
    <>
      <input ref={zip} type="file" accept=".zip,application/zip,application/x-zip-compressed" hidden data-testid="zip" onChange={(e) => read(e.currentTarget)} />
      <input ref={loose} type="file" multiple hidden data-testid="files" onChange={(e) => read(e.currentTarget)} />
    </>
  )

  return (
    <Dialog open={open} onClose={close} title={t(titles[step.name])} closable wide>
      {picker}
      {step.name === 'choose' && (
        <>
          <p>{t('upload.intro')}</p>
          <div className="rounded-lg bg-muted px-4 py-3">
            <p className="text-[13px] font-semibold">{t('upload.files')}</p>
            <p className="text-[13px] text-muted-foreground">{FILE_NAMES.join(', ')}</p>
          </div>
          <p className="text-subtle-foreground">{t('upload.private')}</p>
          <Actions>
            <Button variant="secondary" onClick={close}>
              {t('app.cancel')}
            </Button>
            <Button variant="secondary" onClick={() => loose.current?.click()}>
              {t('upload.loose')}
            </Button>
            <Button onClick={() => zip.current?.click()}>{t('upload.chooseZip')}</Button>
          </Actions>
        </>
      )}

      {step.name === 'reading' && <p role="status">{t('upload.reading')}</p>}

      {step.name === 'bad' && (
        <>
          <Alert tone="destructive">
            <ul className="grid gap-1">
              {(step.problems ?? []).map((p) => (
                <li key={JSON.stringify(p)}>{t(`upload.${p.kind}`, { ...p })}</li>
              ))}
              {!step.problems && <li>{t(step.zip ? `upload.${step.zip}` : 'upload.unreadable')}</li>}
            </ul>
          </Alert>
          <p>{t('upload.keep')}</p>
          <Actions>
            <Button variant="secondary" onClick={close}>
              {t('upload.stay')}
            </Button>
            <Button onClick={() => setStep({ name: 'choose' })}>{t('upload.again')}</Button>
          </Actions>
        </>
      )}

      {step.name === 'confirm' && (
        <>
          <p>{t([step.result.skipped, step.result.clashes, step.result.emptyFiles].some((x) => x.length) ? 'upload.foundPartly' : 'upload.found')}</p>
          <Found {...step} />
          {step.result.unknown.length > 0 && <NotKnown items={step.result.unknown} />}
          <div className="flex gap-3 rounded-lg bg-muted px-4 py-3.5">
            <Database className="mt-0.5 size-5 shrink-0 text-link" strokeWidth={1.5} aria-hidden />
            <div>
              <b className="font-semibold">{t('upload.deletesTitle')}</b>
              <p className="text-muted-foreground">{t('upload.deletes')}</p>
            </div>
          </div>
          {/* Always in sight: with a long list, the buttons would be below the fold. */}
          <div className="sticky -bottom-6 -mx-6 -mb-6 border-t bg-popover px-6 py-4 md:-bottom-8 md:-mx-8 md:-mb-8 md:px-8">
            <Actions>
              <Button variant="secondary" onClick={close}>
                {t('app.cancel')}
              </Button>
              <Button
                onClick={async () => {
                  await replaceData(step.result.dataset)
                  setStep({ ...step, name: 'done' })
                }}
              >
                {t(step.result.unknown.length ? 'unknown.ignore' : 'upload.go')}
              </Button>
            </Actions>
          </div>
        </>
      )}

      {step.name === 'done' && (
        <>
          <Found {...step} />
          {step.result.unknown.length > 0 && (
            <div className="grid gap-3">
              <p>{t('unknown.left')}</p>
              <CopyRequest items={step.result.unknown} />
            </div>
          )}
          <Actions>
            <Button onClick={close}>{t('app.done')}</Button>
          </Actions>
        </>
      )}
    </Dialog>
  )
}

function Found({ result, model }: { result: Good; model: Model }) {
  const { t } = useTranslation()
  const { fleets, vehicles } = result.dataset
  const used = new Set([...vehicles.map((v) => v.fleetId), ...model.purchases.map((p) => p.op.fleetId)])
  const empty = fleets.filter((f) => !used.has(f.id))
  const fact = (label: string, value: ReactNode) => (
    <div className="grid content-start gap-0.5 rounded-lg bg-accent px-4 py-3">
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  )
  const left = ({ file, count, first }: SkippedRows) =>
    [
      t('upload.skipped', { count, n: number(count), file }),
      first && t(first.column ? 'upload.skippedValue' : 'upload.skippedLine', { line: number(first.line), column: first.column, value: first.value || t('upload.blank') }),
    ].filter(Boolean).join(' ')
  const few = (names: string[]) => list(names.slice(0, 5).map((n) => (n.length > 40 ? `${n.slice(0, 40)}…` : n)).concat(names.length > 5 ? ['…'] : []))
  const below = model.purchases.filter((p) => (netCharge(p.op) ?? 0) < 0).length
  const warnings = [
    ...result.skipped.map(left),
    ...result.clashes.map((x) => t(x.file === 'events.jsonl' ? 'upload.clashEvents' : 'upload.clash', { count: x.count, n: number(x.count), file: x.file })),
    ...(below ? [t('upload.belowZero', { count: below, n: number(below) })] : []),
    ...result.emptyFiles.map((file) => t('upload.emptyFile', { file })),
  ]
  const notes = [
    ...result.repeated.map((x) => t('upload.repeated', { count: x.count, n: number(x.count), file: x.file })),
    ...(result.dateOrder ? [t(`upload.${result.dateOrder}`)] : []),
    ...result.unknownCodes.map((x) => t('upload.unknownCodes', { count: x.count, n: number(x.count), file: x.file })),
    ...result.missingOptional.map((file) => t('upload.optional', { file })),
    ...(empty.length
      ? [t('upload.emptyFleets', { count: empty.length, n: number(empty.length), list: few(empty.map((f) => f.name)) })]
      : []),
  ]
  return (
    <>
      <dl className="grid grid-cols-2 gap-2 tabular-nums md:grid-cols-[1fr_1fr_1fr_2fr]">
        {fact(t('upload.fleets'), number(fleets.length))}
        {fact(t('upload.vehicles'), number(vehicles.length))}
        {fact(t('upload.purchases'), number(model.purchases.length))}
        {fact(t('upload.dates'), dateRange(model.period.from, model.period.to))}
      </dl>
      {warnings.length > 0 && (
        <Warning title={t('upload.check')}>
          <ul className="divide-y border-t wrap-anywhere">
            {warnings.map((w) => (
              <li key={w} className="px-5 py-3 text-muted-foreground">{w}</li>
            ))}
          </ul>
        </Warning>
      )}
      {notes.length > 0 && (
        <ul className="grid gap-1 text-[13px] text-subtle-foreground wrap-anywhere">
          {notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
    </>
  )
}

/** A white card with an amber mark: the color points at the title, and the rest reads like any other text. */
const Warning = ({ title, text, children }: { title: string; text?: string; children: ReactNode }) => (
  <section className="overflow-hidden rounded-xl border">
    <div className="flex items-center gap-3.5 px-5 py-4 max-md:items-start">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#fff1d6] text-[#b45309]">
        <TriangleAlert className="size-5" strokeWidth={1.75} aria-hidden />
      </span>
      <div>
        <h3 className="font-semibold">{title}</h3>
        {text && <p className="text-muted-foreground">{text}</p>}
      </div>
    </div>
    {children}
  </section>
)

/** The most names of each kind that are shown. The rest is counted. */
const NAMES = 5

/** What the files bring and the app doesn't know, with what happens to each thing if the person goes on. */
function NotKnown({ items }: { items: Unknown[] }) {
  const { t } = useTranslation()
  const kinds = [...new Set(items.map((x) => x.kind))]
  const columns = 'grid gap-x-6 gap-y-1 px-5 md:grid-cols-[1fr_1fr]'
  return (
    <Warning title={t('unknown.title')} text={t('unknown.text')}>
      <div aria-hidden className={cn(columns, 'border-t bg-muted py-2 text-[13px] font-medium text-muted-foreground max-md:hidden')}>
        <span>{t('unknown.what')}</span>
        <span>{t('unknown.then')}</span>
      </div>
      <ul className="divide-y border-t">
        {kinds.map((kind) => {
          const names = [...new Set(items.filter((x) => x.kind === kind).map((x) => x.name))]
          return (
            <li key={kind} className={cn(columns, 'py-3 wrap-anywhere')}>
              <div className="grid content-start gap-1.5">
                <b className="font-semibold">{t(`unknown.${kind}.label`)}</b>
                <div className="flex flex-wrap gap-1.5">
                  {names.slice(0, NAMES).map((name) => (
                    <span key={name} className="rounded-full bg-accent px-2.5 py-0.5 text-[13px] text-foreground">
                      {name.length > 40 ? `${name.slice(0, 40)}…` : name}
                    </span>
                  ))}
                  {names.length > NAMES && <span className="py-0.5 text-[13px]">{t('request.more', { n: number(names.length - NAMES) })}</span>}
                </div>
              </div>
              <p className="text-muted-foreground">{t(`unknown.${kind}.effect`)}</p>
            </li>
          )
        })}
      </ul>
      <div className="border-t px-5 py-4">
        <CopyRequest items={items} />
      </div>
    </Warning>
  )
}
