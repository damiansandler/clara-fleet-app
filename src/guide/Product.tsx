import { ArrowRight } from 'lucide-react'
import { Card } from '@/components/ui'
import { cn } from '@/lib/cn'
import { href } from '@/lib/router'
import { type Texts, useGuide } from './content'
import { Part, Rich, Table } from './parts'

/** Who does each step of a fill-up, in order. */
const WHO: (keyof Texts['who'])[] = ['admin', 'driver', 'app', 'driver', 'app', 'admin']
/** The payment is the only one that the demo makes up. */
const SIMULATED = 3

export function Product() {
  const g = useGuide()
  const p = g.product
  return (
    <>
      <div className="grid max-w-[46em] gap-3 text-lg/relaxed text-muted-foreground">
        <p className="text-xl/snug text-foreground"><Rich>{p.lead}</Rich></p>
        <p><Rich>{p.text}</Rich></p>
      </div>
      <Part id="recorrido" title={p.pathTitle}>
        <ol className="grid xl:grid-cols-6 xl:gap-x-3">
          {p.path.map((step, i) => {
            const byApp = WHO[i] === 'app'
            return (
              <li key={step.name} className="relative grid grid-cols-[32px_minmax(0,1fr)] gap-x-3.5 pb-6 last:pb-0 xl:block xl:pb-0">
                {i < p.path.length - 1 && (
                  <span aria-hidden className="absolute top-8 bottom-0 left-[15px] w-0.5 bg-border-strong xl:top-[15px] xl:right-[-12px] xl:bottom-auto xl:left-8 xl:h-0.5 xl:w-auto" />
                )}
                <span
                  aria-hidden
                  className={cn(
                    'relative grid size-8 place-items-center rounded-full text-base font-semibold xl:mb-3',
                    byApp ? 'bg-primary text-white' : 'border-2 border-primary bg-card text-link',
                  )}
                >
                  {i + 1}
                </span>
                <div className="grid gap-1 max-xl:pt-1">
                  <p className="text-sm font-semibold text-link">{g.who[WHO[i]]}</p>
                  <h3 className="font-semibold">{step.name}</h3>
                  <p className="text-[15px] text-muted-foreground"><Rich>{step.text}</Rich></p>
                  {i === SIMULATED && (
                    <p className="mt-1 justify-self-start rounded-md border border-dashed border-input px-2 py-0.5 text-sm text-muted-foreground">{g.who.demo}</p>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      </Part>
      <Part id="cambios" title={p.changesTitle}>
        <Table text={p.changes} label={p.changesTitle} />
      </Part>
      <Part id="personas" title={p.peopleTitle}>
        <div className="grid gap-4 lg:grid-cols-3">
          {p.people.map((who) => (
            <Card key={who.name} className="text-base grid content-start gap-3">
              <div className="grid gap-1">
                <h3 className="text-lg/relaxed font-semibold">{who.name}</h3>
                <p className="text-muted-foreground"><Rich>{who.about}</Rich></p>
              </div>
              <div className="grid gap-1">
                <h4 className="text-[15px] font-semibold">{p.wants}</h4>
                <p className="text-muted-foreground"><Rich>{who.wants}</Rich></p>
              </div>
              <div className="grid gap-1">
                <h4 className="text-[15px] font-semibold">{p.does}</h4>
                <Bullets items={who.does} />
              </div>
            </Card>
          ))}
        </div>
        <h3 className="mt-2 font-semibold">{p.othersTitle}</h3>
        <Bullets items={p.others} />
      </Part>
      <Part id="real" title={p.realTitle}>
        <p className="max-w-[46em] text-muted-foreground"><Rich>{p.realText}</Rich></p>
        <Table text={p.real} label={p.realTitle} />
      </Part>
      <a
        href={href('ayuda/como-funciona')}
        className="inline-flex min-h-11 items-center gap-2 justify-self-start rounded-md bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary-hover"
      >
        {p.next}
        <ArrowRight className="size-4" strokeWidth={2} aria-hidden />
      </a>
    </>
  )
}

const Bullets = ({ items }: { items: string[] }) => (
  <ul className="grid list-disc gap-1 pl-4.5 text-muted-foreground marker:text-border-strong">
    {items.map((s) => (
      <li key={s}><Rich>{s}</Rich></li>
    ))}
  </ul>
)
