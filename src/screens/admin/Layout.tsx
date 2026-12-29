import { ArrowLeftRight, LayoutGrid, List, SlidersHorizontal } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'
import { href } from '@/lib/router'

const SECTIONS = [
  { id: 'dashboard', path: 'admin', icon: LayoutGrid },
  { id: 'purchases', path: 'admin/cargas', icon: List },
  { id: 'rules', path: 'admin/reglas', icon: SlidersHorizontal },
] as const

export type Section = (typeof SECTIONS)[number]['id']

const item = 'flex min-h-9.5 items-center gap-3 rounded-md px-3 font-medium hover:bg-white/7 max-lg:min-h-11'

export function Layout({ section, children }: { section: Section; children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div className="grid min-h-[calc(100dvh-36px)] lg:grid-cols-[240px_minmax(0,1fr)] max-lg:grid-rows-[auto_1fr]">
      <nav
        aria-label={t('app.sections')}
        className="on-dark flex gap-1 bg-sidebar p-2 text-white max-lg:items-center max-lg:overflow-x-auto lg:flex-col lg:px-3 lg:py-5"
      >
        <p className="px-3 pt-1 pb-5 text-base font-bold max-lg:hidden">{t('app.name')}</p>
        {SECTIONS.map(({ id, path, icon: Icon }) => (
          <a
            key={id}
            href={href(path)}
            aria-current={id === section ? 'page' : undefined}
            className={cn(
              item,
              id === section && 'bg-white/12 shadow-[inset_3px_0_#00adb1] max-lg:shadow-[inset_0_-3px_#00adb1]',
            )}
          >
            <Icon className="size-[18px] shrink-0" strokeWidth={1.5} aria-hidden />
            {t(`nav.${id}`)}
          </a>
        ))}
        <a href={href('')} className={cn(item, 'whitespace-nowrap max-lg:ml-auto lg:mt-auto')}>
          <ArrowLeftRight className="size-[18px] shrink-0" strokeWidth={1.5} aria-hidden />
          {t('app.changeRole')}
        </a>
      </nav>
      <main className="min-w-0 px-4 pt-5 pb-12 md:px-6 md:pt-7 md:pb-18">
        <div className="mx-auto grid max-w-[1120px] gap-6">{children}</div>
      </main>
    </div>
  )
}
