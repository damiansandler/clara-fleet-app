import { Component, type ReactNode, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { AppProvider } from './app-state'
import { TopBar } from './components/TopBar'
import { Button } from './components/ui'
import { go, useRoute } from './lib/router'
import { Dashboard } from './screens/admin/Dashboard'
import { Detail } from './screens/admin/Detail'
import { Purchases } from './screens/admin/Purchases'
import { Rules } from './screens/admin/Rules'
import { Driver } from './screens/Driver'
import { Entry } from './screens/Entry'

export function App() {
  const { t } = useTranslation()
  return (
    <>
      <p className="grid min-h-9 items-center bg-info-bg px-4 py-1.5 text-[13px] font-medium text-info md:px-6">{t('app.notice')}</p>
      <CrashGuard>
        <AppProvider
          loading={<p role="status" className="p-6">{t('app.loading')}</p>}
          failed={(retry) => (
            <div className="grid justify-items-start gap-3 p-6">
              <p>{t('app.loadError')}</p>
              <Button onClick={retry}>{t('app.retry')}</Button>
            </div>
          )}
        >
          <Screens />
        </AppProvider>
      </CrashGuard>
    </>
  )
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

  if (area === 'conductor' && section) {
    return (
      <>
        <TopBar user={{ role: 'driver', id: section }} />
        <Driver driverId={section} requestId={id} />
      </>
    )
  }
  if (area === 'admin') {
    if (section === 'cargas') return id ? <Detail key={id} id={id} /> : <Purchases />
    if (section === 'reglas') {
      return <Rules fleetId={query.get('flota') ?? ''} rule={query.get('regla') ?? ''} from={query.get('carga') ?? ''} />
    }
    return <Dashboard />
  }
  return (
    <>
      <TopBar />
      <Entry />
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
    <main className="grid justify-items-start gap-3 p-6">
      <h1>{t('app.crashTitle')}</h1>
      <p>{t('app.crashText')}</p>
      <Button onClick={onExit}>{t('app.changeRole')}</Button>
    </main>
  )
}
