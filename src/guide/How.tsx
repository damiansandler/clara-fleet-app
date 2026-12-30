import { ChevronDown, FlaskConical, UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Badge, Card } from '@/components/ui'
import { href } from '@/lib/router'
import { type Block, TOPICS, useGuide } from './content'
import { Film } from './Film'
import { Part, Rich, Table } from './parts'

const GROUPS = ['before', 'after', 'setup'] as const

export function How() {
  const { t } = useTranslation()
  const g = useGuide()
  return (
    <>
      <div className="grid max-w-[46em] gap-2 text-lg/relaxed text-muted-foreground">
        <p><Rich>{g.how.text}</Rich></p>
        <p className="text-base text-subtle-foreground"><Rich>{g.how.films}</Rich></p>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {GROUPS.map((group) => (
          <Card key={group} className="grid content-start gap-2">
            <p className="text-sm font-semibold text-link">{g.groups[group].when}</p>
            <h2 className="text-lg">{g.groups[group].title}</h2>
            <p className="text-muted-foreground"><Rich>{g.groups[group].text}</Rich></p>
            <ul className="mt-1 grid">
              {TOPICS.filter((x) => x.group === group).map((x) => (
                <li key={x.id}>
                  <a href={href(`ayuda/como-funciona/${x.id}`)} className="flex min-h-8 items-center gap-2 py-1 leading-snug font-semibold text-link hover:underline max-md:min-h-11">
                    <span className="w-5 shrink-0 text-subtle-foreground tabular-nums">{TOPICS.indexOf(x) + 1}</span>
                    {g.topics[x.id].title}
                  </a>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
      <details className="group rounded-xl border bg-card">
        <summary className="flex min-h-12 list-none items-center justify-between gap-3 px-5 font-semibold [&::-webkit-details-marker]:hidden">
          {g.how.tryTitle}
          <ChevronDown className="size-4.5 shrink-0 text-link group-open:rotate-180" strokeWidth={1.75} aria-hidden />
        </summary>
        <ol className="grid list-decimal gap-2 border-t py-4 pr-5 pl-10">
          {(t('help.steps', { returnObjects: true }) as string[]).map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </details>
      {GROUPS.map((group) => (
        <section key={group} aria-labelledby={`group-${group}`} className="grid gap-5">
          <h2 id={`group-${group}`} className="border-b pb-2 text-2xl">{g.groups[group].title}</h2>
          {TOPICS.filter((x) => x.group === group).map((x) => {
            const topic = g.topics[x.id]
            return (
              <Card key={x.id} className="p-4 md:p-6">
                <Part id={x.id} level={3} title={`${TOPICS.indexOf(x) + 1}. ${topic.title}`}>
                  <div className="-mt-2 grid gap-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone="neutral" icon={UserRound}>{g.who[x.who]}</Badge>
                      {x.simulated && <Badge tone="info" icon={FlaskConical}>{g.simulated}</Badge>}
                    </div>
                    <p className="max-w-[46em] text-muted-foreground"><Rich>{topic.intro}</Rich></p>
                  </div>
                  <Film name={x.film} title={topic.title} steps={topic.steps} />
                  <details className="group border-t pt-1">
                    <summary className="flex min-h-11 list-none items-center gap-1.5 font-semibold text-link [&::-webkit-details-marker]:hidden">
                      {g.more}
                      <span className="sr-only">: {topic.title}</span>
                      <ChevronDown className="size-4 group-open:rotate-180" strokeWidth={2} aria-hidden />
                    </summary>
                    <div className="grid gap-3 pt-1 pb-2">
                      {(topic.more as Block[]).map((b, i) =>
                        typeof b === 'string' ? (
                          <p key={i} className="max-w-[46em] text-muted-foreground"><Rich>{b}</Rich></p>
                        ) : (
                          <Table key={i} text={b.table} />
                        ),
                      )}
                    </div>
                  </details>
                </Part>
              </Card>
            )
          })}
        </section>
      ))}
    </>
  )
}
