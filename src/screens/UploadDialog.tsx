import { type ReactNode, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { CopyRequest } from '@/components/CopyRequest'
import { Actions, Alert, Button, Dialog } from '@/components/ui'
import { buildModel, type Model } from '@/data/model'
import { netCharge } from '@/data/operations'
import { baseName, FILE_NAMES, readFiles, type SkippedRows, type ReadProblem, type ReadResult } from '@/data/read-files'
import { readChosen } from '@/data/sample'
import { extraFiles, type Unknown } from '@/data/unknown'
import { dateRange, list, number } from '@/lib/format'

type Good = Extract<ReadResult, { ok: true }>
type Step =
  | { name: 'choose' }
  | { name: 'reading' }
  | { name: 'bad'; problems: ReadProblem[] | null; zip?: boolean }
  | { name: 'confirm'; result: Good; model: Model }
  | { name: 'done'; result: Good; model: Model }

export function UploadDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const { replaceData } = useApp()
  const [step, setStep] = useState<Step>({ name: 'choose' })
  const folder = useRef<HTMLInputElement>(null)
  const loose = useRef<HTMLInputElement>(null)

  const close = () => {
    onClose()
    setStep({ name: 'choose' })
  }
  const read = async (input: HTMLInputElement) => {
    const files = [...(input.files ?? [])]
    input.value = '' // so choosing the same folder again works
    if (!files.length) return
    setStep({ name: 'reading' })
    try {
      const result = readFiles(await readChosen(files))
      // The new data is worked out before touching the current one. If something fails, nothing changed.
      if (result.ok) {
        result.unknown.push(...extraFiles(files.map((f) => baseName(f.name)), FILE_NAMES))
        setStep({ name: 'confirm', result, model: buildModel(result.dataset) })
      } else setStep({ name: 'bad', problems: result.problems, zip: files.some((f) => /\.(zip|rar|7z)$/i.test(f.name)) })
    } catch {
      setStep({ name: 'bad', problems: null })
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
      <input
        ref={folder}
        type="file"
        multiple
        hidden
        data-testid="folder"
        {...{ webkitdirectory: '' }}
        onChange={(e) => read(e.currentTarget)}
      />
      <input ref={loose} type="file" multiple hidden data-testid="files" onChange={(e) => read(e.currentTarget)} />
    </>
  )

  return (
    <Dialog open={open} onClose={close} title={t(titles[step.name])}>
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
            <Button onClick={() => folder.current?.click()}>{t('upload.folder')}</Button>
          </Actions>
        </>
      )}

      {step.name === 'reading' && <p role="status">{t('upload.reading')}</p>}

      {step.name === 'bad' && (
        <>
          <Alert tone="destructive">
            <ul className="grid gap-1">
              {step.zip && <li className="font-semibold">{t('upload.zip')}</li>}
              {(step.problems ?? []).map((p) => (
                <li key={JSON.stringify(p)}>{t(`upload.${p.kind}`, { ...p })}</li>
              ))}
              {!step.problems && <li>{t('upload.unreadable')}</li>}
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
          <p>{t([step.result.skipped, step.result.clashes, step.result.unknown, step.result.emptyFiles].some((x) => x.length) ? 'upload.foundPartly' : 'upload.found')}</p>
          <Found {...step} />
          <Alert tone="warning">
            <p>{t('upload.deletes')}</p>
          </Alert>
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
              {t(step.result.unknown.length ? 'unknown.ignore' : 'upload.replace')}
            </Button>
          </Actions>
        </>
      )}

      {step.name === 'done' && (
        <>
          <Found {...step} />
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
  const row = (label: string, value: ReactNode) => (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  )
  const left = ({ file, count, first }: SkippedRows) =>
    [
      t('upload.skipped', { count, n: number(count), file }),
      first && t(first.column ? 'upload.skippedValue' : 'upload.skippedLine', { line: number(first.line), column: first.column, value: first.value || t('upload.blank') }),
    ].filter(Boolean).join(' ')
  const few = (names: string[]) => list(names.slice(0, 5).map((n) => (n.length > 40 ? `${n.slice(0, 40)}…` : n)).concat(names.length > 5 ? ['…'] : []))
  const kinds = [...new Set(result.unknown.map((x) => x.kind))]
  const named = (kind: Unknown['kind']) => few([...new Set(result.unknown.filter((x) => x.kind === kind).map((x) => x.name))])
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
      <dl className="grid gap-2 tabular-nums">
        {row(t('upload.fleets'), number(fleets.length))}
        {row(t('upload.vehicles'), number(vehicles.length))}
        {row(t('upload.purchases'), number(model.purchases.length))}
        {row(t('upload.dates'), dateRange(model.period.from, model.period.to))}
      </dl>
      {warnings.length > 0 && (
        <Alert tone="warning">
          <ul className="grid gap-1 wrap-anywhere">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Alert>
      )}
      {kinds.length > 0 && (
        <section className="grid gap-3 rounded-lg border px-4 py-3.5">
          <div>
            <h3 className="font-semibold">{t('unknown.title')}</h3>
            <p className="text-[13px] text-subtle-foreground">{t('unknown.text')}</p>
          </div>
          <ul className="grid gap-2.5 wrap-anywhere">
            {kinds.map((kind) => (
              <li key={kind}>
                <b className="font-semibold">{t(`unknown.${kind}.label`)}:</b> {named(kind)}
                <div className="text-[13px] text-subtle-foreground">{t(`unknown.${kind}.effect`)}</div>
              </li>
            ))}
          </ul>
          <CopyRequest items={result.unknown} />
        </section>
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
