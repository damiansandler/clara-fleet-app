import { Ban, Check, Clock, Eye, Minus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { State } from '@/closing/labels'
import { Badge } from './ui'

export function StateBadge({ state }: { state: State }) {
  const { t } = useTranslation()
  const look = {
    review: { tone: 'warning', icon: Eye },
    waiting: { tone: 'neutral', icon: Clock },
    ready: { tone: 'success', icon: Check },
    void: { tone: 'neutral', icon: Minus },
  } as const
  return <Badge {...look[state]}>{t(`state.${state}`)}</Badge>
}

/** What the app answered to a new request */
export function DecisionBadge({ rejected }: { rejected: boolean }) {
  const { t } = useTranslation()
  return rejected ? (
    <Badge tone="destructive" icon={Ban}>{t('state.rejected')}</Badge>
  ) : (
    <Badge tone="success" icon={Check}>{t('state.approved')}</Badge>
  )
}
