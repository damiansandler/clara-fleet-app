import { useEffect, useState } from 'react'
import { DemoControls, DemoDate, DemoStrip, type Role } from '@/components/DemoStrip'
import { TopBar } from '@/components/TopBar'
import { linkStyle } from '@/components/ui'
import { cn } from '@/lib/cn'
import { lastPlace } from '@/lib/last-place'
import { href } from '@/lib/router'
import { TABS, type Tab, TOPICS, useGuide } from './content'
import { How } from './How'
import { Product } from './Product'
import { Reference } from './Reference'

/** `parts` is what follows `ayuda` in the address: the tab and the place in it. */
export default function Guide({ parts }: { parts: string[] }) {
  const g = useGuide()
  const tab: Tab = TABS.find((x) => x === parts[0]) ?? 'producto'
  const place = parts[1]
  const back = lastPlace.read()
  const role: Role = back.startsWith('conductor') ? 'driver' : 'admin'

  const index: { title?: string; items: { id: string; name: string }[] }[] = {
    producto: [{
      items: [
        { id: 'recorrido', name: g.product.pathTitle },
        { id: 'cambios', name: g.product.changesTitle },
        { id: 'personas', name: g.product.peopleTitle },
        { id: 'real', name: g.product.realTitle },
      ],
    }],
    'como-funciona': (['before', 'after', 'setup'] as const).map((group) => ({
      title: g.groups[group].title,
      items: TOPICS.filter((x) => x.group === group).map((x) => ({ id: x.id, name: g.topics[x.id].title })),
    })),
    consultar: [{ items: Object.entries(g.reference.sections).map(([id, name]) => ({ id, name })) }],
  }[tab]
  const ids = index.flatMap((x) => x.items.map((i) => i.id))
  const reading = useReading(ids)

  useEffect(() => {
    const title = place && ids.includes(place) ? document.getElementById(`${place}-title`) : null
    if (title) showPart(place)
    else {
      window.scrollTo(0, 0)
      document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true })
    }
  }, [tab, place])

  const title = { producto: g.product.title, 'como-funciona': g.how.title, consultar: g.reference.title }[tab]
  return (
    <>
      <DemoStrip>
        <DemoDate />
        <DemoControls role={role} />
      </DemoStrip>
      <TopBar role={role} />
      <div className="border-b bg-card">
        <div className="mx-auto max-w-[1280px] px-4 pt-3 md:px-6">
          <a href={href(back)} className={cn(linkStyle, 'inline-flex items-center max-md:min-h-11')}>{g.back}</a>
          <nav aria-label={g.title} className="-mb-px flex gap-x-5 overflow-x-auto pt-1 max-md:gap-x-4">
            {TABS.map((x) => (
              <a
                key={x}
                href={href(`ayuda/${x}`)}
                aria-current={x === tab ? 'page' : undefined}
                className={cn(
                  'flex min-h-11 items-center border-b-2 text-base font-semibold whitespace-nowrap -outline-offset-2 max-md:text-sm',
                  x === tab ? 'border-primary text-link' : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {g.tabs[x]}
              </a>
            ))}
          </nav>
        </div>
      </div>
      <div className="mx-auto grid max-w-[1280px] grid-cols-[minmax(0,1fr)] gap-x-10 px-4 pt-6 pb-16 md:px-6 md:pt-8 lg:grid-cols-[248px_minmax(0,1fr)]">
        <nav aria-label={g.onThisPage} className="sticky top-6 grid max-h-[calc(100dvh-48px)] content-start gap-4 self-start overflow-y-auto max-lg:hidden">
          {index.map((group, i) => (
            <div key={i} className="grid gap-0.5">
              <p className="px-3 pb-1 text-sm font-semibold text-subtle-foreground">{group.title ?? g.onThisPage}</p>
              {group.items.map((x) => (
                <a
                  key={x.id}
                  href={href(`ayuda/${tab}/${x.id}`)}
                  aria-current={reading === x.id ? 'location' : undefined}
                  // The address doesn't change if it's the same one, but the person may have scrolled away.
                  onClick={() => showPart(x.id)}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-[15px] -outline-offset-2 hover:bg-accent',
                    reading === x.id ? 'bg-accent font-semibold text-link' : 'text-muted-foreground',
                  )}
                >
                  {x.name}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <main className="grid min-w-0 text-base content-start gap-9">
          <h1 tabIndex={-1} className="-mb-6 text-[32px]/tight">{title}</h1>
          {tab === 'producto' ? <Product /> : tab === 'como-funciona' ? <How /> : <Reference />}
        </main>
      </div>
    </>
  )
}

function showPart(id: string) {
  document.getElementById(id)?.scrollIntoView()
  document.getElementById(`${id}-title`)?.focus({ preventScroll: true })
}

/** The part of the page that is being read, to mark it in the index. */
function useReading(ids: string[]) {
  const [reading, setReading] = useState<string>()
  const key = ids.join()
  useEffect(() => {
    const look = () => {
      const passed = ids.filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < window.innerHeight * 0.35)
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      setReading(atEnd && window.scrollY > 0 ? ids.at(-1) : passed.at(-1))
    }
    look()
    window.addEventListener('scroll', look, { passive: true })
    window.addEventListener('resize', look)
    return () => {
      window.removeEventListener('scroll', look)
      window.removeEventListener('resize', look)
    }
  }, [key])
  return reading
}
