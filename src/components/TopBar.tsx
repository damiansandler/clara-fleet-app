import { Building2, ChevronDown, CircleHelp, CircleUserRound, Globe } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import logo from '@/assets/clara-symbol.png'
import { companyOf } from '@/data/company'
import { cn } from '@/lib/cn'
import { number } from '@/lib/format'
import { ChoiceMenu } from './ChoiceMenu'
import { useDriverName, type User } from './people'
import { StateBadge } from './state-badge'
import { Dialog } from './ui'

/** The only one with its texts written is Spanish. */
const LANGUAGES = [
  { code: 'es', name: 'Español', ready: true },
  { code: 'pt-BR', name: 'Português (Brasil)', ready: false },
  { code: 'en', name: 'English', ready: false },
]

export const Logo = () => {
  const { t } = useTranslation()
  return <img src={logo} alt={t('bar.logo')} width={22} height={22} className="shrink-0" />
}

const action =
  'flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-md px-2.5 hover:bg-accent data-[state=open]:bg-accent max-lg:w-11 max-lg:px-0 max-lg:hover:bg-white/12 max-lg:data-[state=open]:bg-white/12'
const icon = { className: 'size-[18px] shrink-0', strokeWidth: 1.5, 'aria-hidden': true }

/** `beside`: on a computer the logo is already in the menu on the left. */
export function TopBar({ user, beside }: { user: User; beside?: boolean }) {
  const { t } = useTranslation()
  return (
    <header
      aria-label={t('bar.label')}
      className={cn(
        'flex h-13 items-center gap-3 border-b bg-sidebar px-3 text-white max-lg:border-sidebar-border max-lg:[&>*>:focus-visible]:outline-white lg:bg-card lg:pr-6 lg:pl-0 lg:text-foreground',
        beside && 'lg:col-start-2',
      )}
    >
      <div className={cn('flex h-full shrink-0 items-center lg:w-13 lg:justify-center lg:bg-sidebar', beside && 'lg:hidden')}>
        <Logo />
      </div>
      <CompanyName className={beside ? 'lg:pl-6' : 'lg:pl-3'} />
      <div className="ml-auto flex shrink-0 items-center lg:gap-1">
        <Language />
        <Help />
        <UserName user={user} />
      </div>
    </header>
  )
}

function CompanyName({ className }: { className?: string }) {
  const { t } = useTranslation()
  const { model } = useApp()
  const company = companyOf(model.data.fleets)
  const name =
    'name' in company
      ? company.name
      : company.count
        ? t('bar.companies', { count: company.count, n: number(company.count) })
        : t('bar.noCompany')
  const initials = 'name' in company && name.split(' ').slice(0, 2).map((w) => w[0].toUpperCase()).join('')
  return (
    <p className={cn('flex min-w-0 items-center gap-2.5 font-semibold', className)}>
      <span
        aria-hidden
        className="grid size-7 shrink-0 place-items-center rounded-full border border-border-strong bg-muted text-[11px] font-bold max-lg:hidden"
      >
        {initials || <Building2 className="size-3.5" strokeWidth={1.5} />}
      </span>
      <span className="truncate max-lg:text-[13px]" title={name}>
        {name}
      </span>
    </p>
  )
}

function Language() {
  const { t, i18n } = useTranslation()
  const now = LANGUAGES.find((l) => l.code === i18n.language) ?? LANGUAGES[0]
  return (
    <ChoiceMenu
      value={now.code}
      choices={LANGUAGES.map((l) => ({ value: l.code, name: l.name, lang: l.code, off: l.ready ? undefined : t('bar.later') }))}
      onChoose={(code) => void i18n.changeLanguage(code)}
    >
      <button type="button" className={cn(action, 'lg:font-medium lg:text-link')} aria-label={`${t('bar.language')}: ${now.name}`}>
        <Globe {...icon} />
        <span className="max-lg:hidden">{now.name}</span>
        <ChevronDown className="size-4 max-lg:hidden" strokeWidth={1.5} aria-hidden />
      </button>
    </ChoiceMenu>
  )
}

function Help() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const steps = t('help.steps', { returnObjects: true }) as string[]
  const state = (badge: ReactNode, text: string) => (
    <div className="grid gap-x-3 gap-y-1 sm:grid-cols-[176px_minmax(0,1fr)]">
      <dt>{badge}</dt>
      <dd className="text-muted-foreground">{text}</dd>
    </div>
  )
  return (
    <>
      <button type="button" className={action} aria-label={t('bar.help')} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <CircleHelp {...icon} />
        <span className="max-lg:hidden">{t('bar.help')}</span>
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('help.title')} closable>
        <section className="grid gap-2">
          <h3 className="font-semibold">{t('help.try')}</h3>
          <ol className="grid list-decimal gap-1.5 pl-5">
            {steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </section>
        <section className="grid gap-3 border-t pt-4">
          <h3 className="font-semibold">{t('help.states')}</h3>
          <p className="text-[13px] text-subtle-foreground">{t('help.before')}</p>
          <dl className="grid gap-3">
            {(['approved', 'rejected', 'asked', 'granted', 'denied'] as const).map((s) => (
              <div key={s}>{state(<StateBadge state={s} />, t(`help.${s}`))}</div>
            ))}
          </dl>
          <p className="text-[13px] text-subtle-foreground">{t('help.after')}</p>
          <dl className="grid gap-3">
            {(['review', 'waiting', 'ready', 'void'] as const).map((s) => (
              <div key={s}>{state(<StateBadge state={s} />, t(`help.${s}`))}</div>
            ))}
          </dl>
        </section>
      </Dialog>
    </>
  )
}

/** Who is using the app. It is changed from the strip of the demo, above. */
function UserName({ user }: { user: User }) {
  const { t } = useTranslation()
  const driver = useDriverName(user)
  const name = user.role === 'admin' ? t('bar.admin') : (driver ?? user.id)
  return (
    <p className="flex min-w-0 items-center gap-1.5 px-2.5 max-lg:px-1.5 max-lg:text-[13px]">
      <CircleUserRound {...icon} className={cn(icon.className, 'max-lg:hidden')} />
      <span className="sr-only">{t('bar.user')}</span>
      <span className="max-w-44 truncate max-lg:max-w-24" title={name}>
        {name}
      </span>
    </p>
  )
}
