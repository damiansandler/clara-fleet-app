import { ChevronDown, CircleUserRound, LogOut } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'
import { go } from '@/lib/router'
import { ChoiceMenu } from './ChoiceMenu'
import { driverPath, useDriverName, usePeople, type User } from './people'

/** What belongs to the demo and not to the product: the notice and, once there is data, the controls. */
export function DemoStrip({ dark, children }: { dark?: boolean; children?: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div
      className={cn(
        'flex min-h-9 flex-wrap items-center justify-between gap-x-4 px-4 py-1 text-[13px] font-medium md:px-6',
        dark ? 'border-b border-white/12 text-white/85' : 'bg-info-bg text-info',
      )}
    >
      <p>{t('app.notice')}</p>
      {children}
    </div>
  )
}

const button =
  'flex min-h-8 min-w-0 items-center gap-1.5 rounded-md px-2 font-semibold whitespace-nowrap hover:bg-white/60 data-[state=open]:bg-white/60 max-md:min-h-11'
const icon = { className: 'size-4 shrink-0', strokeWidth: 1.5, 'aria-hidden': true }

/** Changes who is using the app. */
export function DemoControls({ user }: { user: User }) {
  const { t } = useTranslation()
  const people = usePeople()
  const driver = useDriverName(user)
  const name = user.role === 'admin' ? t('bar.admin') : (driver ?? user.id)
  return (
    <div className="flex items-center gap-x-2 max-md:-mx-2 max-md:w-[calc(100%+16px)] max-md:justify-between">
      <ChoiceMenu
        value={user.role === 'driver' ? driverPath(user.id) : 'admin'}
        choices={[
          { value: 'admin', name: t('bar.admin'), about: t('demo.adminAbout') },
          ...people.map((p) => ({ value: driverPath(p.id), name: p.name, about: p.about })),
        ]}
        onChoose={go}
      >
        <button type="button" className={button}>
          <span className="font-medium">{t('demo.role')}</span>
          <CircleUserRound {...icon} />
          <span className="max-w-44 truncate">{name}</span>
          <ChevronDown {...icon} />
        </button>
      </ChoiceMenu>
      <button type="button" className={cn(button, 'shrink-0')} onClick={() => go('')}>
        <LogOut {...icon} />
        {t('app.changeRole')}
      </button>
    </div>
  )
}
