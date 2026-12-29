import { Building2, Check, ChevronDown, CircleHelp, CircleUserRound, Globe, LogOut } from 'lucide-react'
import { DropdownMenu, Popover } from 'radix-ui'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import logo from '@/assets/clara-symbol.png'
import { companyOf } from '@/data/company'
import { cn } from '@/lib/cn'
import { number } from '@/lib/format'
import { go } from '@/lib/router'
import { matches, usePeople } from './people'
import { DecisionBadge, StateBadge } from './state-badge'
import { Dialog, Field } from './ui'

export type User = { role: 'admin' } | { role: 'driver'; id: string }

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
const floating = 'z-50 rounded-lg border border-border-strong bg-popover text-popover-foreground shadow-menu'

/** `beside`: on a computer the logo is already in the menu on the left. */
export function TopBar({ user, beside }: { user?: User; beside?: boolean }) {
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
        <UserMenu user={user} />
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
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className={cn(action, 'lg:font-medium lg:text-link')} aria-label={`${t('bar.language')}: ${now.name}`}>
        <Globe {...icon} />
        <span className="max-lg:hidden">{now.name}</span>
        <ChevronDown className="size-4 max-lg:hidden" strokeWidth={1.5} aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={4} collisionPadding={12} className={cn(floating, 'min-w-60 p-1.5')}>
          <DropdownMenu.RadioGroup value={now.code} onValueChange={(code) => void i18n.changeLanguage(code)}>
            {LANGUAGES.map((l) => (
              <DropdownMenu.RadioItem
                key={l.code}
                value={l.code}
                disabled={!l.ready}
                className="flex min-h-10 cursor-pointer items-center gap-2 rounded-sm px-2.5 outline-none data-disabled:cursor-default data-disabled:text-subtle-foreground data-highlighted:bg-accent"
              >
                <span lang={l.code}>{l.name}</span>
                {!l.ready && <span className="ml-auto text-[13px]">{t('bar.later')}</span>}
                <DropdownMenu.ItemIndicator className="ml-auto">
                  <Check className="size-4" aria-hidden />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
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
            {state(<DecisionBadge rejected={false} />, t('help.approved'))}
            {state(<DecisionBadge rejected />, t('help.rejected'))}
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

function UserMenu({ user }: { user?: User }) {
  const { t } = useTranslation()
  const people = usePeople()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const person = user?.role === 'driver' ? people.find((p) => p.id === user.id) : undefined
  const name = user?.role === 'admin' ? t('bar.admin') : (person?.name ?? t('bar.demoUser'))
  const shown = people.filter((p) => matches(p, search))

  const change = (next: boolean) => {
    setOpen(next)
    if (next) setSearch('')
  }
  const enter = (path: string) => {
    change(false)
    go(path)
  }
  const row = (key: string, title: string, about: string, current: boolean, path: string) => (
    <button
      key={key}
      type="button"
      aria-current={current || undefined}
      onClick={() => enter(path)}
      className={cn('flex min-h-11 w-full items-center gap-2 rounded-sm px-2.5 py-1.5 text-left hover:bg-accent', current && 'bg-accent')}
    >
      <span className="min-w-0 flex-1">
        <b className="block truncate font-semibold">{title}</b>
        <span className="block truncate text-[13px] text-subtle-foreground">{about}</span>
      </span>
      {current && <Check className="size-4 shrink-0" aria-hidden />}
    </button>
  )

  return (
    <Popover.Root open={open} onOpenChange={change}>
      <Popover.Trigger className={action} aria-label={t('bar.user', { name })}>
        <CircleUserRound {...icon} />
        <span className="max-w-44 truncate max-lg:hidden">{name}</span>
        <ChevronDown className="size-4 shrink-0 max-lg:hidden" strokeWidth={1.5} aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={4}
          collisionPadding={12}
          aria-label={t('bar.use')}
          // The keyboard of a phone would cover the list if the search took the focus.
          onOpenAutoFocus={(e) => window.matchMedia('(pointer: coarse)').matches && e.preventDefault()}
          className={cn(
            floating,
            'flex max-h-(--radix-popover-content-available-height) w-[min(340px,calc(100vw-24px))] flex-col gap-2 p-2.5',
          )}
        >
          <p className="px-2.5 pt-1 text-[13px] text-subtle-foreground">{t('bar.use')}</p>
          {row('admin', t('bar.admin'), t('bar.adminAbout'), user?.role === 'admin', 'admin')}
          {people.length > 0 && (
            <div className="grid min-h-0 gap-2 border-t pt-2.5">
              <Field
                id="user-search"
                type="search"
                className="px-1"
                label={`${t('bar.drivers')} (${number(people.length)})`}
                placeholder={t('entry.search')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div className="max-h-64 min-h-0 overflow-y-auto p-0.5">
                {shown.map((p) => row(p.id, p.name, p.short, p.id === person?.id, `conductor/${encodeURIComponent(p.id)}`))}
                {!shown.length && <p className="px-2.5 py-2">{t('entry.noMatch')}</p>}
              </div>
            </div>
          )}
          {user && (
            <button
              type="button"
              onClick={() => enter('')}
              className="flex min-h-11 shrink-0 items-center gap-2.5 border-t px-2.5 pt-2 text-left hover:text-link"
            >
              <LogOut {...icon} />
              <span>
                <b className="block font-semibold">{t('bar.exit')}</b>
                <span className="block text-[13px] text-subtle-foreground">{t('bar.exitText')}</span>
              </span>
            </button>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
