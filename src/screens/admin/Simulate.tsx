import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { StateBadge } from '@/components/state-badge'
import { Button, Dialog, LinkButton, Simulated } from '@/components/ui'
import type { Purchase } from '@/data/model'
import type { NewRequest } from '@/rules/new-request'
import { type Outcome, outcomesFor } from '@/rules/payment'

/** Where the fill-up ends up with each one */
const ENDS: Record<Outcome, { state: Purchase['state']; label: string }> = {
  complete: { state: 'ready', label: 'purchases.ready' },
  'no-charge': { state: 'waiting', label: 'purchases.charge' },
  'no-documents': { state: 'waiting', label: 'purchases.documents' },
  amount: { state: 'review', label: 'purchases.review' },
  shop: { state: 'review', label: 'purchases.review' },
  plate: { state: 'review', label: 'purchases.review' },
  twice: { state: 'ready', label: 'purchases.ready' },
  cancelled: { state: 'void', label: 'state.void' },
}

// What was pressed goes away, so the title takes its place for the keyboard.
const toTitle = () => setTimeout(() => document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true }))

/** Only in the demo: what happens after an approved request. */
export function Simulate({ request }: { request: NewRequest }) {
  const { t } = useTranslation()
  const { model, simulate } = useApp()
  const [choosing, setChoosing] = useState(false)
  return (
    <div className="grid justify-items-start gap-2">
      <Button onClick={() => setChoosing(true)}>{t('payment.simulate')}</Button>
      <Simulated>{t('payment.about')}</Simulated>
      <Dialog open={choosing} onClose={() => setChoosing(false)} title={t('payment.choose')} closable>
        <p className="-mt-2 text-subtle-foreground">{t('payment.chooseText')}</p>
        <ul className="grid gap-2">
          {outcomesFor(model, request).map((o) => (
            <li key={o}>
              <button
                type="button"
                onClick={() => {
                  simulate(request.id, o)
                  toTitle()
                }}
                className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border border-border-strong bg-card px-3 py-2.5 text-left hover:border-input hover:bg-accent"
              >
                <span className="flex-[1_1_230px]">
                  <b className="block font-semibold">{t(`payment.outcome.${o}`)}</b>
                  <span className="text-[13px] text-subtle-foreground">{t(`payment.what.${o}`)}</span>
                </span>
                <StateBadge state={ENDS[o].state} label={t(ENDS[o].label)} />
              </button>
            </li>
          ))}
        </ul>
      </Dialog>
    </div>
  )
}

/** What was simulated, with the way to go on or to choose another. What is in a file of entries stays as it is. */
export function SimulatedNow({ purchase, request }: { purchase: Purchase; request: NewRequest }) {
  const { t } = useTranslation()
  const { simulate } = useApp()
  const outcome = request.outcome ?? 'complete'
  return (
    <>
      <Simulated>{t('payment.done', { what: t(`payment.outcome.${outcome}`) })}</Simulated>
      {purchase.state === 'waiting' && (
        <Button
          variant="secondary"
          size="small"
          onClick={() => {
            simulate(request.id, 'complete')
            toTitle()
          }}
        >
          {t('payment.arrive')}
        </Button>
      )}
      {purchase.state !== 'exported' && (
        <LinkButton
          onClick={() => {
            simulate(request.id, null)
            toTitle()
          }}
        >
          {t('payment.undo')}
        </LinkButton>
      )}
    </>
  )
}
