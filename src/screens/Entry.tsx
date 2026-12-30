import { ArrowRight, LayoutGrid, type LucideIcon, Smartphone, Upload } from 'lucide-react'
import { useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import logo from '@/assets/clara-logo.png'
import { LanguageMenu } from '@/components/LanguageMenu'
import { Actions, Button, Dialog } from '@/components/ui'
import { hasWork } from '@/data/storage'
import { websiteIn } from '@/i18n'
import { cn } from '@/lib/cn'
import { dateRange, list, number } from '@/lib/format'
import { go } from '@/lib/router'
import { leaveTo } from '@/lib/track'
import { drivers } from '@/rules/new-request'
import { UploadDialog } from './UploadDialog'

export function Entry() {
  const { t, i18n } = useTranslation()
  const { model, original, isSample, work, persistent, replaceData } = useApp()
  const anyDriver = drivers(model).length > 0
  const [dialog, setDialog] = useState<'upload' | 'back' | null>(null)
  const { data } = model
  const touched = !isSample || hasWork(work)
  const companies = [...new Set(data.fleets.map((f) => f.legalEntity).filter(Boolean))]
  const counts = [
    t('units.fleets', { count: data.fleets.length, n: number(data.fleets.length) }),
    t('units.vehicles', { count: data.vehicles.length, n: number(data.vehicles.length) }),
    t('units.purchases', { count: original.purchases.length, n: number(original.purchases.length) }),
    dateRange(model.period.from, model.period.to),
  ]

  return (
    <div className="on-dark flex min-h-dvh flex-col bg-night text-white">
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col px-4 pt-5 pb-10 md:px-8 md:pt-7">
        <header className="flex flex-wrap items-center gap-x-3 gap-y-4">
          <a
            href={websiteIn(i18n.language)}
            aria-label={t('entry.website')}
            title={t('entry.website')}
            className="-m-2.5 mr-auto shrink-0 rounded-md p-2.5"
            onClick={(e) => leaveTo(e.currentTarget, 'website', 'start')}
            onAuxClick={(e) => e.button === 1 && leaveTo(e.currentTarget, 'website', 'start')}
          >
            <img src={logo} alt="" width={121} height={24} />
          </a>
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
            <div className="grid auto-rows-fr gap-3.5">
              <Role icon={LayoutGrid} title={t('entry.enterAdmin')} text={t('entry.adminText')} note={t('entry.adminBest')} onClick={() => go('admin')} />
              <Role
                light
                icon={Smartphone}
                title={t('entry.enterDriver')}
                text={t(anyDriver ? 'entry.driverText' : 'entry.noDrivers')}
                disabled={!anyDriver}
                onClick={() => go('conductor')}
              />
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

/** The two ways in have the same size. The background tells them apart. The note says where it's best to use it. */
const Role = ({ icon: Icon, title, text, note, light, disabled, onClick }: {
  icon: LucideIcon
  title: string
  text: string
  note?: string
  light?: boolean
  disabled?: boolean
  onClick: () => void
}) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className={cn(
      'group flex w-full items-center gap-4 rounded-2xl p-4 text-left text-foreground shadow-overlay transition-colors md:px-6',
      light ? 'bg-[#dcefff] enabled:hover:bg-info-bg' : 'bg-card enabled:hover:bg-accent',
    )}
  >
    <span className={cn('grid size-12 shrink-0 place-items-center rounded-xl text-white max-md:size-11', light ? 'bg-sidebar' : 'bg-primary')}>
      <Icon className="size-6" strokeWidth={1.5} aria-hidden />
    </span>
    <span className="min-w-0 flex-1">
      <b className="block text-lg/[1.35] font-semibold md:text-[22px]/[1.3]">{title}</b>
      <span className="mt-0.5 block text-muted-foreground md:text-[15px]">{text}</span>
      {note && <span className="block text-[13px] text-subtle-foreground">{note}</span>}
    </span>
    {!disabled && (
      <ArrowRight className="size-6 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" strokeWidth={2} aria-hidden />
    )}
  </button>
)
