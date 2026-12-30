import type { ReactNode } from 'react'

/** A table inside its own card: the title and what it says above, the rows below. On a phone each row stacks, inside the same card. */
export function Frame(props: { id?: string; title?: ReactNode; text?: ReactNode; aside?: ReactNode; foot?: ReactNode; children: ReactNode }) {
  return (
    <section id={props.id} data-keep={props.id} className="scroll-mt-4 overflow-clip rounded-xl border bg-card shadow-card">
      {(props.title || props.aside) && (
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 border-b px-4 py-3.5">
          <div className="flex-[1_1_280px]">
            <h2 tabIndex={-1}>{props.title}</h2>
            {props.text && <p className="text-subtle-foreground">{props.text}</p>}
          </div>
          {props.aside}
        </div>
      )}
      {props.children}
      {props.foot && <div className="border-t px-4 py-2">{props.foot}</div>}
    </section>
  )
}

export const TABLE = 'w-full border-collapse max-md:block'
export const HEAD = 'border-b bg-muted text-left text-xs text-muted-foreground'
export const TH = 'px-4 py-2.5 font-semibold whitespace-nowrap'
/** Stacks on a phone; `max-md:grid-cols-…` says how. */
export const ROW = 'border-b last:border-b-0 max-md:grid max-md:px-4 max-md:py-3.5'
export const CELL = 'md:px-4 md:py-3'
