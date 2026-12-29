import { ArrowLeftToLine, ArrowRightToLine, FileCheck, LayoutGrid, List, SlidersHorizontal, Truck } from 'lucide-react'
import { Tooltip } from 'radix-ui'
import { type ReactElement, type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Logo, TopBar } from '@/components/TopBar'
import { cn } from '@/lib/cn'
import { href } from '@/lib/router'
import { menuFolded, rememberMenu } from './menu-state'

const SECTIONS = [
  { id: 'dashboard', path: 'admin', icon: LayoutGrid },
  { id: 'purchases', path: 'admin/cargas', icon: List },
  { id: 'closing', path: 'admin/cierre', icon: FileCheck },
  { id: 'fleet', path: 'admin/flota', icon: Truck },
  { id: 'rules', path: 'admin/reglas', icon: SlidersHorizontal },
] as const

export type Section = (typeof SECTIONS)[number]['id']

const item = 'flex min-h-9.5 items-center gap-3 rounded-md px-3 font-medium hover:bg-white/7 max-lg:min-h-11 max-sm:px-2'

/** On a computer the menu can be folded down to its icons. On a phone it's always a row. */
export function Layout({ section, children }: { section: Section; children: ReactNode }) {
  const { t } = useTranslation()
  const [folded, setFolded] = useState(menuFolded)
  const fold = t(folded ? 'nav.unfold' : 'nav.fold')
  // On a phone, the names of some languages only fit in small letters.
  const long = SECTIONS.map(({ id }) => t(`nav.${id}`)).join('').length > 38
  const FoldIcon = folded ? ArrowRightToLine : ArrowLeftToLine
  return (
    <div
      className={cn(
        'grid min-h-[calc(100dvh-40px)] grid-cols-[minmax(0,1fr)] grid-rows-[auto_auto_1fr] lg:grid-rows-[auto_1fr]',
        folded ? 'lg:grid-cols-[64px_minmax(0,1fr)]' : 'lg:grid-cols-[240px_minmax(0,1fr)]',
      )}
    >
      <TopBar user={{ role: 'admin' }} beside />
      <nav
        aria-label={t('app.sections')}
        className="on-dark flex gap-1 bg-sidebar p-2 max-sm:justify-between max-sm:gap-0 text-white max-lg:items-center max-lg:overflow-x-auto lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:flex-col lg:px-3 lg:pt-0 lg:pb-5"
      >
        <Tooltip.Provider delayDuration={200}>
          <div className={cn('mb-2 flex shrink-0 items-center max-lg:hidden', folded ? 'flex-col' : 'justify-between pl-3')}>
            <div className="flex h-13 items-center">
              <Logo />
            </div>
            <Name show={folded} name={fold}>
              <button
                type="button"
                aria-label={fold}
                aria-expanded={!folded}
                onClick={() => {
                  rememberMenu(!folded)
                  setFolded(!folded)
                }}
                className="grid size-10 place-items-center rounded-md text-white/75 hover:bg-white/7 hover:text-white"
              >
                <FoldIcon className="size-[18px]" strokeWidth={1.5} aria-hidden />
              </button>
            </Name>
          </div>
          {SECTIONS.map(({ id, path, icon: Icon }) => (
            <Name key={id} show={folded} name={t(`nav.${id}`)}>
              <a
                href={href(path)}
                aria-current={id === section ? 'page' : undefined}
                className={cn(
                  item,
                  long && 'max-sm:px-1.5 max-sm:text-xs',
                  folded && 'lg:justify-center lg:px-0',
                  id === section && 'bg-white/12 shadow-[inset_3px_0_#a4eb71] max-lg:shadow-[inset_0_-3px_#a4eb71]',
                )}
              >
                <Icon className="size-[18px] shrink-0 max-sm:hidden" strokeWidth={1.5} aria-hidden />
                <span className={cn(folded && 'lg:sr-only')}>{t(`nav.${id}`)}</span>
              </a>
            </Name>
          ))}
        </Tooltip.Provider>
      </nav>
      <main className="min-w-0 px-4 pt-5 pb-12 md:px-6 md:pt-7 md:pb-18">
        <div className="mx-auto grid max-w-[1120px] gap-6">{children}</div>
      </main>
    </div>
  )
}

/** The name of an icon, with the mouse or the keyboard, while the menu is folded. */
const Name = ({ show, name, children }: { show: boolean; name: string; children: ReactElement }) => {
  const [open, setOpen] = useState(false)
  return (
    <Tooltip.Root open={show && open} onOpenChange={setOpen}>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="right"
          sideOffset={10}
          className="z-50 rounded-md bg-foreground px-2.5 py-1.5 text-[13px] font-medium text-white shadow-menu max-lg:hidden"
        >
          {name}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
