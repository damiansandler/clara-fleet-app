import { Ban, Bell, Check, Clock, type LucideIcon, X } from 'lucide-react'
import { Popover } from 'radix-ui'
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { cn } from '@/lib/cn'
import { dayHour, money, number, requestName } from '@/lib/format'
import { href, useRoute, withReturn } from '@/lib/router'
import type { Stage } from '@/rules/exception'
import { type Notice, noticesOf, untold } from '@/rules/notices'
import { findingTitle } from './finding-text'
import { reasonText } from './ReasonPicker'
import { LinkButton } from './ui'

const LOOK: Record<Stage, { icon: LucideIcon; tone: string }> = {
  asked: { icon: Clock, tone: 'bg-warning-bg text-warning' },
  approved: { icon: Check, tone: 'bg-success-bg text-success' },
  rejected: { icon: Ban, tone: 'bg-destructive-bg text-destructive' },
  granted: { icon: Check, tone: 'bg-success-bg text-success' },
  denied: { icon: Ban, tone: 'bg-destructive-bg text-destructive' },
}

/** Long enough to read it, and it waits while the mouse or the keyboard is on it */
const ON_SCREEN = 8000

/** The bell of the Admin: what the app decided on its own and who waits for an answer. */
export function Notifications({ className }: { className?: string }) {
  const { t } = useTranslation()
  const { work, markRead } = useApp()
  const [area, section, id] = useRoute().parts
  const [open, setOpen] = useState(false)
  const [popped, setPopped] = useState<string[]>([])
  const notices = useMemo(() => noticesOf(work.requests), [work.requests])
  const unread = notices.filter((n) => n.unread)
  const opened = area === 'admin' && section === 'cargas' ? id : undefined

  // Opening a request, from anywhere, is reading its notice. The rest pop up once.
  useEffect(() => {
    const fresh = untold(notices).map((n) => n.request.id).filter((x) => x !== opened)
    if (fresh.length) setPopped((shown) => [...shown, ...fresh])
    markRead(opened ? [opened] : [], fresh)
  }, [notices, opened, markRead])

  const count = unread.length ? t('notices.unread', { count: unread.length, n: number(unread.length) }) : ''
  return (
    <>
      <Popover.Root
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          setPopped([])
        }}
      >
        <Popover.Trigger className={cn(className, 'relative')} aria-label={[t('notices.title'), count].filter(Boolean).join(': ')}>
          <Bell className="size-[18px] shrink-0" strokeWidth={1.5} aria-hidden />
          <span className="max-lg:hidden">{t('notices.title')}</span>
          {unread.length > 0 && (
            <span
              aria-hidden
              className="grid h-5 min-w-5 place-items-center rounded-full bg-destructive px-1.5 text-xs font-bold text-white tabular-nums max-lg:absolute max-lg:top-0.5 max-lg:right-0"
            >
              {number(unread.length)}
            </span>
          )}
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="end"
            sideOffset={4}
            collisionPadding={12}
            aria-label={t('notices.title')}
            className="z-50 flex max-h-[min(560px,var(--radix-popover-content-available-height))] w-[min(420px,calc(100vw-24px))] flex-col rounded-lg border border-border-strong bg-popover text-popover-foreground shadow-menu"
          >
            <div className="flex min-h-13 flex-wrap items-center justify-between gap-x-4 px-4 py-1.5">
              <h2>{t('notices.title')}</h2>
              {unread.length > 0 && (
                <LinkButton className="text-[13px]" onClick={() => markRead(unread.map((n) => n.request.id), [])}>
                  {t('notices.readAll')}
                </LinkButton>
              )}
            </div>
            {notices.length ? (
              <ul className="overflow-y-auto border-t" tabIndex={-1}>
                {notices.map((n) => (
                  <li key={n.request.id} className={cn('border-t first:border-t-0', n.unread && 'bg-accent')}>
                    <a
                      href={href(withReturn(`admin/cargas/${encodeURIComponent(n.request.id)}`))}
                      onClick={() => setOpen(false)}
                      className="flex gap-3 px-4 py-3 hover:bg-muted"
                    >
                      <NoticeText notice={n} />
                      {n.unread && (
                        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-link">
                          <span className="sr-only">{t('notices.new')}</span>
                        </span>
                      )}
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="border-t px-4 py-5 text-subtle-foreground">{t('notices.none')}</p>
            )}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      <PopUp
        notices={notices.filter((n) => popped.includes(n.request.id) && n.unread)}
        onClose={() => setPopped([])}
        onOpen={() => {
          setPopped([])
          setOpen(true)
        }}
      />
    </>
  )
}

/** Who, how much and where, and what the app answered. */
function NoticeText({ notice: { request: r, stage } }: { notice: Notice }) {
  const { t } = useTranslation()
  const { model } = useApp()
  const { icon: Icon, tone } = LOOK[stage]
  const titles = (action: 'reject' | 'warn') => r.decision.findings.filter((f) => f.action === action).map((f) => findingTitle(t, f)).join('. ')
  const alerts = titles('warn')
  const driver = model.data.assignments.find((a) => a.driverId === r.driverId)?.driverName ?? r.driverId
  const why =
    stage !== 'approved' ? titles('reject') : alerts ? t('notices.withAlert', { what: alerts }) : t('detail.allGood')
  return (
    <>
      <span className={cn('grid size-8 shrink-0 place-items-center rounded-full', tone)}>
        <Icon className="size-4" strokeWidth={2} aria-hidden />
      </span>
      <span className="grid min-w-0 flex-1 gap-0.5 tabular-nums">
        <span className="font-semibold">{t(`notices.${stage}`)}</span>
        <span>{t('notices.who', { driver, amount: money(r.amount), site: model.look.sites.get(r.siteId)?.name ?? r.siteId })}</span>
        <span className="text-muted-foreground">{why}</span>
        {stage === 'asked' && r.asked && <span className="text-muted-foreground">{t('exception.driverReason', { reason: reasonText(t, r.asked.reason) })}</span>}
        <span className="text-[13px] text-subtle-foreground">{[requestName(r.id), dayHour(r.at)].join(' · ')}</span>
      </span>
    </>
  )
}

/** Shows up on its own at the top right. It closes by itself, and the bell keeps it. */
function PopUp({ notices, onClose, onOpen }: { notices: Notice[]; onClose: () => void; onOpen: () => void }) {
  const { t } = useTranslation()
  const [held, setHeld] = useState(false)
  const showing = notices.map((n) => n.request.id).join()
  useEffect(() => {
    if (!showing) setHeld(false)
    if (!showing || held) return
    const timer = setTimeout(onClose, ON_SCREEN)
    return () => clearTimeout(timer)
  }, [showing, held])
  return createPortal(
    <div role="status" className="pointer-events-none fixed top-26 right-3 z-40 w-[min(380px,calc(100vw-24px))] max-lg:top-42 lg:right-6">
      {notices.length > 0 && (
        <div
          className="pointer-events-auto flex items-start gap-1 rounded-lg border border-border-strong bg-popover p-1.5 text-popover-foreground shadow-menu"
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={() => setHeld(false)}
        >
          {notices.length === 1 ? (
            <a
              href={href(withReturn(`admin/cargas/${encodeURIComponent(notices[0].request.id)}`))}
              className="flex min-w-0 flex-1 gap-3 rounded-md p-2.5 hover:bg-accent"
            >
              <NoticeText notice={notices[0]} />
            </a>
          ) : (
            <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 rounded-md p-2.5 text-left hover:bg-accent">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-info-bg text-info">
                <Bell className="size-4" aria-hidden />
              </span>
              <span className="grid">
                <span className="font-semibold">{t('notices.several', { n: number(notices.length) })}</span>
                <span className="text-link underline underline-offset-3">{t('notices.see')}</span>
              </span>
            </button>
          )}
          <button
            type="button"
            aria-label={t('app.close')}
            onClick={() => {
              setHeld(false)
              onClose()
            }}
            className="grid size-9 shrink-0 place-items-center rounded-md hover:bg-accent max-md:size-11"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}
    </div>,
    document.body,
  )
}
