import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'
import { requestName } from '@/lib/format'
import { goBack } from '@/lib/places'
import { href, returnPath, useRoute } from '@/lib/router'
import { linkStyle } from './ui'

const SECTIONS: Record<string, string> = {
  cargas: 'purchases',
  vehiculos: 'vehicles',
  flota: 'vehicles',
  conductores: 'drivers',
  tarjetas: 'cards',
  estaciones: 'stations',
  tanques: 'tanks',
  contabilidad: 'closing',
  cierre: 'closing',
  reportes: 'reports',
  reglas: 'rules',
}
const ONE: Record<string, string> = { vehiculos: 'detail.backVehicle', tarjetas: 'detail.backCard', estaciones: 'detail.backStation' }

/** Back to the place it was opened from, with its name, or without one to the place given. */
export function BackLink({ path, name }: { path: string; name: string }) {
  const { t } = useTranslation()
  const from = returnPath(useRoute().query)
  const nameOf = (address: string) => {
    const [place, search] = address.split('?')
    const [, section = '', id] = place.split('/')
    if (id && section === 'cargas') return t('rules.backTo', { id: requestName(decodeURIComponent(id)) })
    if (id && ONE[section]) return t(ONE[section])
    if (section === 'conductores' && new URLSearchParams(search).get('conductor')) return t('detail.backDriver')
    return SECTIONS[section] ? t('app.backTo', { place: t(`nav.${SECTIONS[section]}`) }) : t('app.backDashboard')
  }
  return (
    <a href={href(from ?? path)} onClick={goBack} className={cn(linkStyle, 'justify-self-start')}>
      {from ? nameOf(from) : name}
    </a>
  )
}
