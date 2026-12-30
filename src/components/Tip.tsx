import { type ReactNode, useId } from 'react'
import { useTranslation } from 'react-i18next'
import type es from '@/i18n/es.json'
import { cn } from '@/lib/cn'
import { InfoTip } from './ui'

/** What each number, state and word of the app means. All of them are in the `tips` texts. */
export type Tip = keyof (typeof es)['tips']

/** A name with its explanation next to it. In a title it goes inside, so that both stay together. */
export function Named({ name, tip, children }: { name: string; tip: Tip; /** What is shown, when it's more than the name */ children?: ReactNode }) {
  const { t } = useTranslation()
  return (
    <span className="inline-flex max-w-full items-center gap-0.5">
      <span className="min-w-0">{children ?? name}</span>
      <InfoTip what={name}>{t(`tips.${tip}`)}</InfoTip>
    </span>
  )
}

/** A card that is pressed as a whole and also explains its number: a button can't go inside another, so the first one stretches over the card. */
export function PressCard(props: { name: string; tip: Tip; icon?: ReactNode; className?: string; onClick: () => void; children: ReactNode }) {
  const { t } = useTranslation()
  const id = useId()
  return (
    <div className={cn('relative rounded-xl border bg-card tabular-nums transition-colors hover:border-input', props.className)}>
      <div className="flex items-center gap-2">
        {props.icon}
        <span className="flex min-w-0 items-center gap-0.5">
          <button
            type="button"
            aria-describedby={id}
            onClick={props.onClick}
            className="min-w-0 text-left after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
          >
            {props.name}
          </button>
          <span className="relative z-10 grid"><InfoTip what={props.name}>{t(`tips.${props.tip}`)}</InfoTip></span>
        </span>
      </div>
      <div id={id} className="grid gap-1">{props.children}</div>
    </div>
  )
}

/** On a phone a table has no headings: what each of its columns means, all together above the rows. */
export function Legend({ of }: { of: readonly { name: string; tip: Tip }[] }) {
  const { t } = useTranslation()
  if (!of.length) return null
  return (
    <details className="border-b px-4 md:hidden">
      <summary className="min-h-11 py-3 text-[13px] font-semibold text-link">{t('app.whatIsEach')}</summary>
      <dl className="grid gap-2.5 pb-4 text-[13px]">
        {of.map((x) => (
          <div key={x.name}>
            <dt className="font-semibold">{x.name}</dt>
            <dd className="text-subtle-foreground">{t(`tips.${x.tip}`)}</dd>
          </div>
        ))}
      </dl>
    </details>
  )
}
