import { Building2, CircleHelp, CircleUserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import logo from '@/assets/clara-symbol.png'
import { companyOf } from '@/data/company'
import { cn } from '@/lib/cn'
import { number } from '@/lib/format'
import { href, useRoute } from '@/lib/router'
import { LanguageMenu } from './LanguageMenu'
import type { Role } from './DemoStrip'
import { Notifications } from './Notifications'

export const Logo = () => {
  const { t } = useTranslation()
  return <img src={logo} alt={t('bar.logo')} width={22} height={22} className="shrink-0" />
}

const action =
  'flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-md px-2.5 hover:bg-accent data-[state=open]:bg-accent max-lg:w-11 max-lg:px-0 max-lg:hover:bg-white/12 max-lg:data-[state=open]:bg-white/12'
const icon = { className: 'size-[18px] shrink-0', strokeWidth: 1.5, 'aria-hidden': true }

/** `name`: who is using it, if it's someone in particular. `beside`: on a computer the logo is already in the menu on the left. */
export function TopBar({ role, name, beside }: { role: Role; name?: string; beside?: boolean }) {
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
        <LanguageMenu className={cn(action, 'lg:font-medium lg:text-link')} />
        {role === 'admin' && <Notifications className={action} />}
        <Help />
        <UserName name={name || t(role === 'admin' ? 'bar.admin' : 'entry.driver')} />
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

function Help() {
  const { t } = useTranslation()
  const here = useRoute().parts[0] === 'ayuda'
  return (
    <a href={href('ayuda')} className={cn(action, here && 'bg-accent max-lg:bg-white/12')} aria-label={t('bar.help')} aria-current={here ? 'page' : undefined}>
      <CircleHelp {...icon} />
      <span className="max-lg:hidden">{t('bar.help')}</span>
    </a>
  )
}

/** Who is using the app. It is changed from the strip of the demo, above. */
function UserName({ name }: { name: string }) {
  const { t } = useTranslation()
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
