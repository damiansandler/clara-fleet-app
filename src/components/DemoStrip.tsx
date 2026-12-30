import { ChevronDown, CircleUserRound, LogOut } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { cn } from '@/lib/cn'
import { hour, longDate } from '@/lib/format'
import { go } from '@/lib/router'
import { ChoiceMenu } from './ChoiceMenu'
import { InfoTip } from './ui'

export type Role = 'admin' | 'driver'

/** What belongs to the demo and not to the product: the notice and, once there is data, the controls. */
export function DemoStrip({ children }: { children?: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 bg-info-bg px-4 py-1 text-[13px] font-medium text-info md:px-6">
      <p>{t('app.notice')}</p>
      {children}
    </div>
  )
}

const button =
  'flex min-h-8 min-w-0 items-center gap-1.5 rounded-md px-2 font-semibold whitespace-nowrap hover:bg-white/60 data-[state=open]:bg-white/60 max-md:min-h-11'
const icon = { className: 'size-4 shrink-0', strokeWidth: 1.5, 'aria-hidden': true }

/** What the app takes as today, which comes from the files. Otherwise a request made now with a date of months ago looks like a mistake. */
export function DemoDate() {
  const { t } = useTranslation()
  const { closing } = useApp().model
  const date = longDate(closing)
  return (
    <p className="flex items-center gap-0.5 md:mr-auto">
      {t('demo.date', { date })}
      <InfoTip what={t('demo.dateWhat')}>{t('demo.dateInfo', { date, time: hour(closing) })}</InfoTip>
    </p>
  )
}

/** Changes who is using the app. */
export function DemoControls({ role }: { role: Role }) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center gap-x-2 max-md:-mx-2 max-md:w-[calc(100%+16px)] max-md:justify-between">
      <ChoiceMenu
        value={role === 'driver' ? 'conductor' : 'admin'}
        choices={[
          { value: 'admin', name: t('bar.admin'), about: t('demo.adminAbout') },
          { value: 'conductor', name: t('entry.driver'), about: t('demo.driverAbout') },
        ]}
        onChoose={go}
      >
        <button type="button" className={button}>
          <span className="font-medium">{t('demo.role')}</span>
          <CircleUserRound {...icon} />
          <span>{t(role === 'admin' ? 'bar.admin' : 'entry.driver')}</span>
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
