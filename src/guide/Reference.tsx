import { useTranslation } from 'react-i18next'
import { StateBadge } from '@/components/state-badge'
import { cn } from '@/lib/cn'
import { type Texts, useGuide } from './content'
import { Part, Rich, Table } from './parts'

/** What each role can do today in the app. */
const CAN: { row: keyof Texts['reference']['roles']['rows']; admin?: true; driver?: true }[] = [
  { row: 'request', driver: true },
  { row: 'ask', driver: true },
  { row: 'own', driver: true },
  { row: 'all', admin: true },
  { row: 'authorize', admin: true },
  { row: 'resolve', admin: true },
  { row: 'fleet', admin: true },
  { row: 'change', admin: true },
  { row: 'block', admin: true },
  { row: 'tank', admin: true },
  { row: 'export', admin: true },
]

export function Reference() {
  const g = useGuide()
  const r = g.reference
  return (
    <>
      <p className="max-w-[46em] text-lg/relaxed text-muted-foreground"><Rich>{r.text}</Rich></p>
      <Part id="roles" title={r.sections.roles}>
        <Roles />
      </Part>
      <Part id="secciones" title={r.sections.secciones}>
        <Table text={r.menu} />
      </Part>
      <Part id="estados" title={r.sections.estados}>
        <States />
      </Part>
      <Part id="reglas" title={r.sections.reglas}>
        <p className="max-w-[46em] text-muted-foreground"><Rich>{r.rules.text}</Rich></p>
        <Table text={r.rules.rejects} />
        <Table text={r.rules.warns} />
        <p className="max-w-[46em] text-muted-foreground"><Rich>{r.rules.many}</Rich></p>
      </Part>
      <Part id="numeros" title={r.sections.numeros}>
        <Table text={r.numbers} />
      </Part>
      <Part id="palabras" title={r.sections.palabras}>
        <Table text={r.words} />
      </Part>
    </>
  )
}

function Roles() {
  const g = useGuide()
  const text = g.reference.roles
  const dot = (yes?: true) => (
    <td className="px-2 py-3 text-center align-middle">
      <span aria-hidden className={cn('inline-block size-3 rounded-full border-2 align-middle', yes ? 'border-primary bg-primary' : 'border-border-strong')} />
      <span className="sr-only">{yes ? g.yes : g.no}</span>
    </td>
  )
  return (
    <>
      <p className="max-w-[46em] text-muted-foreground"><Rich>{text.text}</Rich></p>
      <div className="overflow-hidden rounded-lg border bg-card">
        <table className="w-full border-collapse text-left">
          <thead className="bg-muted text-[15px]">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-semibold">{text.can}</th>
              <th scope="col" className="w-20 px-2 py-2.5 text-center font-semibold md:w-32">{g.who.admin}</th>
              <th scope="col" className="w-22 px-2 py-2.5 text-center font-semibold md:w-32">{g.who.driver}</th>
            </tr>
          </thead>
          <tbody>
            {CAN.map(({ row, admin, driver }) => (
              <tr key={row} className="border-t">
                <th scope="row" className="px-4 py-3 font-medium">{text.rows[row]}</th>
                {dot(admin)}
                {dot(driver)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid max-w-[46em] gap-2 text-muted-foreground">
        <p><Rich>{text.note}</Rich></p>
        <p><Rich>{text.demo}</Rich></p>
      </div>
    </>
  )
}

function States() {
  const { t } = useTranslation()
  const text = useGuide().reference.states
  const list = (title: string, states: ('approved' | 'rejected' | 'asked' | 'granted' | 'denied' | 'review' | 'waiting' | 'ready' | 'exported' | 'void')[]) => (
    <div className="grid content-start gap-3 rounded-lg border bg-card p-4">
      <h3 className="font-semibold">{title}</h3>
      <dl className="grid gap-3">
        {states.map((s) => (
          <div key={s} className="grid gap-1">
            <dt><StateBadge state={s} /></dt>
            <dd className="text-muted-foreground">{t(`help.${s}`)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        {list(t('help.before'), ['approved', 'rejected', 'asked', 'granted', 'denied'])}
        {list(t('help.after'), ['review', 'waiting', 'ready', 'exported', 'void'])}
      </div>
      <p className="max-w-[46em] text-muted-foreground"><Rich>{text.labels}</Rich></p>
      <Table text={text.table} />
      <p className="max-w-[46em] text-muted-foreground"><Rich>{text.why}</Rich></p>
    </>
  )
}
