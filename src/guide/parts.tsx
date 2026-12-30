import { Fragment, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'
import type { TableText } from './content'

/** `[[key]]` is a name of the app, taken from its own texts so that it's always the one on the screen. `**text**` is bold. */
export function Rich({ children }: { children: string }) {
  const { t } = useTranslation()
  const names = (text: string, bold: boolean) =>
    text.split(/\[\[(.+?)\]\]/).map((part, i) => {
      if (i % 2 === 0) return part
      return bold ? t(part) : <b key={i} className="font-semibold text-foreground">{t(part)}</b>
    })
  return children.split('**').map((part, i) =>
    i % 2 ? (
      <b key={i} className="font-semibold text-foreground">{names(part, true)}</b>
    ) : (
      <Fragment key={i}>{names(part, false)}</Fragment>
    ),
  )
}

/** On a phone each row becomes a block, so nothing has to be read sideways. */
export function Table({ text, label }: { text: TableText; label?: string }) {
  const [first, ...others] = text.head
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <table className="w-full border-collapse text-left max-md:block" aria-label={label}>
        <thead className="bg-muted text-[15px] max-md:sr-only">
          <tr>
            {[first, ...others].map((h, i) => (
              <th key={i} scope="col" className="px-4 py-2.5 font-semibold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="max-md:block">
          {text.rows.map(([name, ...cells], i) => (
            <tr key={i} className="border-t align-top max-md:block max-md:px-4 max-md:py-3 max-md:first:border-t-0">
              <th scope="row" className={cn('font-semibold max-md:block md:px-4 md:py-3', others.length > 1 ? 'md:w-[28%]' : 'md:w-[36%]')}>
                <Rich>{name}</Rich>
              </th>
              {cells.map((cell, n) => (
                <td key={n} className="text-muted-foreground max-md:mt-1 max-md:block md:px-4 md:py-3">
                  {others.length > 1 && <span className="block text-sm text-subtle-foreground md:hidden">{others[n]}</span>}
                  <Rich>{cell}</Rich>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** A part of the page with its own address. */
export function Part({ id, title, level = 2, children, className }: { id: string; title: ReactNode; level?: 2 | 3; children: ReactNode; className?: string }) {
  const Title = `h${level}` as const
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn('grid scroll-mt-6 gap-4', className)}>
      <Title id={`${id}-title`} tabIndex={-1} className="text-2xl font-semibold text-balance outline-none">
        {title}
      </Title>
      {children}
    </section>
  )
}
