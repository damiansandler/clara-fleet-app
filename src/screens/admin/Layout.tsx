import { LayoutGrid, List, SlidersHorizontal } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Logo, TopBar } from '@/components/TopBar'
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
    <div className="grid min-h-[calc(100dvh-36px)] grid-cols-[minmax(0,1fr)] grid-rows-[auto_auto_1fr] lg:grid-cols-[240px_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
      <TopBar user={{ role: 'admin' }} beside />
      <nav
        aria-label={t('app.sections')}
        className="on-dark flex gap-1 bg-sidebar p-2 text-white max-lg:items-center max-lg:overflow-x-auto lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:flex-col lg:px-3 lg:pt-0 lg:pb-5"
      >
        <div className="mb-2 flex h-13 shrink-0 items-center px-3 max-lg:hidden">
          <Logo />
        </div>
        {SECTIONS.map(({ id, path, icon: Icon }) => (
          <a
            key={id}
            href={href(path)}
            aria-current={id === section ? 'page' : undefined}
            className={cn(
              item,
              id === section && 'bg-white/12 shadow-[inset_3px_0_#a4eb71] max-lg:shadow-[inset_0_-3px_#a4eb71]',
            )}
          >
            <Icon className="size-[18px] shrink-0" strokeWidth={1.5} aria-hidden />
            {t(`nav.${id}`)}
          </a>
        ))}
      </nav>
      <main className="min-w-0 px-4 pt-5 pb-12 md:px-6 md:pt-7 md:pb-18">
        <div className="mx-auto grid max-w-[1120px] gap-6">{children}</div>
      </main>
    </div>
  )
}
