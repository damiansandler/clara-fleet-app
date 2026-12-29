import { ArrowRight, LayoutGrid, Smartphone, Upload } from 'lucide-react'
import { useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import logo from '@/assets/clara-logo.png'
import { LanguageMenu } from '@/components/LanguageMenu'
import { driverPath, usePeople } from '@/components/people'
import { Actions, Button, Dialog } from '@/components/ui'
import { hasWork } from '@/data/storage'
import { cn } from '@/lib/cn'
import { dateRange, list, number } from '@/lib/format'
import { go } from '@/lib/router'
import { UploadDialog } from './UploadDialog'

export function Entry() {
  const { t } = useTranslation()
  const { model, isSample, work, persistent, replaceData } = useApp()
  const people = usePeople()
  const [dialog, setDialog] = useState<'upload' | 'back' | null>(null)
  const { data } = model
  const touched = !isSample || hasWork(work)
  const companies = [...new Set(data.fleets.map((f) => f.legalEntity).filter(Boolean))]
  const counts = [
    t('units.fleets', { count: data.fleets.length, n: number(data.fleets.length) }),
    t('units.vehicles', { count: data.vehicles.length, n: number(data.vehicles.length) }),
    t('units.purchases', { count: model.purchases.length, n: number(model.purchases.length) }),
    dateRange(model.period.from, model.period.to),
  ]

  return (
    <div className="on-dark flex min-h-dvh flex-col bg-night text-white">
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col px-4 pt-5 pb-10 md:px-8 md:pt-7">
        <header className="flex flex-wrap items-center gap-x-3 gap-y-4">
          <img src={logo} alt={t('bar.logo')} width={121} height={24} className="mr-auto shrink-0" />
          <p className="flex items-center gap-2.5 rounded-full border border-white/18 bg-white/10 px-3.5 py-1.5 text-xs/[1.35] font-medium max-md:order-1 max-md:w-full max-md:rounded-2xl md:text-[13px]/[1.4]">
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-[#5b9bff] ring-3 ring-[#5b9bff]/30" />
            {t('app.notice')}
          </p>
          <LanguageMenu className="flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-md px-2.5 font-medium hover:bg-white/12 data-[state=open]:bg-white/12 max-lg:w-11 max-lg:px-0" />
        </header>
        <div className="my-auto grid gap-8 pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)] lg:items-center lg:gap-16 lg:py-10">
          <div className="grid gap-4 md:gap-5">
            <h1 className="font-title text-[42px]/[1.08] font-semibold tracking-[-0.02em] md:text-[60px]/[1.08]">
              <Trans i18nKey="entry.title" components={[<em key="0" className="text-[#6ea8ff]" />]} />
            </h1>
            <p className="max-w-[30em] text-base text-white/85 md:text-xl/[1.5]">{t('entry.tagline')}</p>
            <div className="mt-1 grid justify-items-start gap-1 border-t border-white/20 pt-4 text-white/85 md:mt-3 md:pt-5">
              <h2 className="text-sm text-white">{t(isSample ? 'entry.loadedSample' : 'entry.loadedOwn')}</h2>
              {companies.length > 0 && <p>{list(companies.slice(0, 4))}</p>}
              <p>{counts.join(' · ')}</p>
              {!persistent && <p className="font-medium text-white">{t('upload.memory')}</p>}
              {touched && (
                <button
                  type="button"
                  className="min-h-11 text-left font-semibold text-white underline underline-offset-3"
                  onClick={() => setDialog('back')}
                >
                  {t('entry.back')}
                </button>
              )}
            </div>
          </div>

          <section aria-label={t('entry.how')} className="grid gap-3.5">
            <button
              type="button"
              onClick={() => go('admin')}
              className="group flex w-full items-center gap-4 rounded-2xl bg-card p-5 text-left text-foreground shadow-overlay transition-colors hover:bg-accent md:px-6 md:py-8"
            >
              <span className="grid size-14 shrink-0 place-items-center self-start rounded-xl bg-primary text-primary-foreground max-md:size-11">
                <LayoutGrid className="size-6" strokeWidth={1.5} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <b className="block text-xl/[1.3] font-semibold md:text-2xl/[1.3]">{t('entry.enterAdmin')}</b>
                <span className="mt-1 block text-muted-foreground md:text-base">{t('entry.adminText')}</span>
              </span>
              <Arrow className="size-6 text-primary" />
            </button>
            <div className="rounded-2xl border border-white/18 bg-[#020d29]/75 p-5">
              <div className="flex items-start gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-white/12">
                  <Smartphone className="size-5" strokeWidth={1.5} aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <b className="block text-lg/[1.4] font-semibold">{t('entry.enterDriver')}</b>
                  <p className="text-white/80">{people.length ? t('entry.driverText') : t('entry.noDrivers')}</p>
                </div>
              </div>
              {people.length > 0 && (
                <ul className="mt-3.5 grid gap-2 sm:grid-cols-3">
                  {people.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        title={p.about}
                        onClick={() => go(driverPath(p.id))}
                        className="group flex min-h-11 w-full items-center justify-between gap-2 rounded-md border border-white/30 px-3 py-2 text-left font-semibold transition-colors hover:border-white/60 hover:bg-white/12"
                      >
                        {p.name}
                        <Arrow />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 px-1 text-sm text-white/80">
              <button
                type="button"
                className="flex min-h-11 items-center gap-2 font-semibold text-white underline underline-offset-3"
                onClick={() => setDialog('upload')}
              >
                <Upload className="size-4 shrink-0" strokeWidth={2} aria-hidden />
                {t('entry.upload')}
              </button>
              <p className="min-w-0">{t('entry.uploadText')}</p>
            </div>
          </section>
        </div>
      </main>

      <UploadDialog open={dialog === 'upload'} onClose={() => setDialog(null)} />
      <Dialog open={dialog === 'back'} onClose={() => setDialog(null)} title={t('entry.backTitle')}>
        <p>{t('entry.backText')}</p>
        <Actions>
          <Button variant="secondary" onClick={() => setDialog(null)}>
            {t('app.cancel')}
          </Button>
          <Button onClick={() => replaceData(null).then(() => setDialog(null))}>{t('entry.backConfirm')}</Button>
        </Actions>
      </Dialog>
    </div>
  )
}

const Arrow = ({ className }: { className?: string }) => (
  <ArrowRight
    className={cn('size-[18px] shrink-0 text-[#a4eb71] transition-transform group-hover:translate-x-0.5', className)}
    strokeWidth={2}
    aria-hidden
  />
)
