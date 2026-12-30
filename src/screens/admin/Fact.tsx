import type { ReactNode } from 'react'

export const Fact = ({ name, children }: { name: ReactNode; children: ReactNode }) => (
  <div className="flex flex-wrap justify-between gap-x-6 gap-y-0.5 border-t py-2.5 first:border-t-0">
    <dt className="text-muted-foreground">{name}</dt>
    <dd className="text-right font-medium tabular-nums">{children}</dd>
  </div>
)

export const Metric = ({ name, main, note }: { name: ReactNode; main: string; note: ReactNode }) => (
  <div className="grid content-start gap-1 px-5 py-3 tabular-nums">
    <span className="text-[13px] font-medium text-muted-foreground">{name}</span>
    <span className="text-2xl font-bold">{main}</span>
    <span className="text-[13px] text-subtle-foreground">{note}</span>
  </div>
)
