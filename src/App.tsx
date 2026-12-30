import { Component, type ReactNode, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { AppProvider } from './app-state'
import { DemoControls, DemoStrip } from './components/DemoStrip'
import type { User } from './components/people'
import { TopBar } from './components/TopBar'
import { Button } from './components/ui'
import { go, useRoute } from './lib/router'
import { CardPage } from './screens/admin/CardPage'
import { Closing } from './screens/admin/Closing'
import { Dashboard } from './screens/admin/Dashboard'
import { Detail } from './screens/admin/Detail'
import { Fleet } from './screens/admin/Fleet'
import { Purchases } from './screens/admin/Purchases'
import { Vehicle } from './screens/admin/Vehicle'
import { Reports } from './screens/admin/Reports'
import { Rules } from './screens/admin/Rules'
import { Station } from './screens/admin/Station'
import { Driver } from './screens/Driver'
import { Entry } from './screens/Entry'

export function App() {
  const { t } = useTranslation()
  return (
    <CrashGuard>
      <AppProvider
        loading={
          <>
            <DemoStrip />
            <p role="status" className="p-6">{t('app.loading')}</p>
          </>
        }
        failed={(retry) => (
          <>
            <DemoStrip />
            <div className="grid justify-items-start gap-3 p-6">
              <p>{t('app.loadError')}</p>
              <Button onClick={retry}>{t('app.retry')}</Button>
            </div>
          </>
        )}
      >
        <Screens />
      </AppProvider>
    </CrashGuard>
  )
}

const TABLES: Record<string, 'vehicles' | 'drivers' | 'cards' | 'stations'> = {
  vehiculos: 'vehicles',
  conductores: 'drivers',
  tarjetas: 'cards',
  estaciones: 'stations',
  flota: 'vehicles',
}

function Screens() {
  const { parts, query } = useRoute()
  const [area, section, id] = parts
  const path = parts.join('/')
  const first = useRef(true)

  // Each new screen starts at the top, with the title read aloud.
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (!query.get('regla')) window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true })
  }, [path])

  const user: User | undefined =
    area === 'admin' ? { role: 'admin' } : area === 'conductor' && section ? { role: 'driver', id: section } : undefined

  if (!user) return <Entry />

  const screen = () => {
    if (user.role === 'admin') {
      if (section === 'cargas') return id ? <Detail key={id} id={id} /> : <Purchases />
      // 'cierre' and 'flota' are the addresses of the version before: links to them still work.
      if (section === 'contabilidad' || section === 'cierre') return <Closing />
      if (section === 'reportes') return <Reports />
      if (section === 'vehiculos' && id) return <Vehicle key={id} id={id} tab={query.get('ver') ?? ''} />
      if (section === 'tarjetas' && id) return <CardPage key={id} id={id} />
      if (section === 'estaciones' && id) return <Station key={id} id={id} />
      const table = section && TABLES[section]
      if (table) return <Fleet key={table} tab={table} fleetId={query.get('flota') ?? ''} driverId={query.get('conductor') ?? ''} />
      if (section === 'reglas') {
        return <Rules fleetId={query.get('flota') ?? ''} rule={query.get('regla') ?? ''} from={query.get('carga') ?? ''} />
      }
      return <Dashboard />
    }
    return (
      <>
        <TopBar user={user} />
        <Driver driverId={user.id} requestId={id} />
      </>
    )
  }
  return (
    <>
      <DemoStrip>
        <DemoControls user={user} />
      </DemoStrip>
      {screen()}
    </>
  )
}

/** If a screen fails, it says so and offers a way out instead of leaving the page blank. */
class CrashGuard extends Component<{ children: ReactNode }, { crashed: boolean }> {
  state = { crashed: false }
  static getDerivedStateFromError() {
    return { crashed: true }
  }
  render() {
    if (!this.state.crashed) return this.props.children
    return (
      <Crash
        onExit={() => {
          go('')
          this.setState({ crashed: false })
        }}
      />
    )
  }
}

function Crash({ onExit }: { onExit: () => void }) {
  const { t } = useTranslation()
  return (
    <>
      <DemoStrip />
      <main className="grid justify-items-start gap-3 p-6">
        <h1>{t('app.crashTitle')}</h1>
        <p>{t('app.crashText')}</p>
        <Button onClick={onExit}>{t('app.changeRole')}</Button>
      </main>
    </>
  )
}
