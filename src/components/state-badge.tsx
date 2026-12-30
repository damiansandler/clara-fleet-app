import { Ban, Check, Clock, Eye, FileCheck, Minus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Purchase } from '@/data/model'
import { type Stage, stageOf } from '@/rules/exception'
import type { NewRequest } from '@/rules/new-request'
import { Badge } from './ui'

const LOOK = {
  review: { tone: 'warning', icon: Eye },
  waiting: { tone: 'neutral', icon: Clock },
  ready: { tone: 'success', icon: Check },
  exported: { tone: 'info', icon: FileCheck },
  void: { tone: 'neutral', icon: Minus },
  approved: { tone: 'success', icon: Check },
  rejected: { tone: 'destructive', icon: Ban },
  asked: { tone: 'warning', icon: Clock },
  granted: { tone: 'success', icon: Check },
  denied: { tone: 'destructive', icon: Ban },
} as const

/** The state of a purchase, or the one of a new request. */
export function StateBadge({ state, forDriver, label }: { state: Purchase['state'] | Stage; forDriver?: boolean; label?: string }) {
  const { t } = useTranslation()
  return <Badge {...LOOK[state]}>{label ?? t(forDriver && state === 'asked' ? 'driver.asked' : `state.${state}`)}</Badge>
}

/** What the rules answered to a new request and, if there was one, what the Admin did after. */
export function RequestBadges({ request }: { request: NewRequest }) {
  const stage = stageOf(request)
  if (stage === 'approved' || stage === 'rejected') return <StateBadge state={stage} />
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      <StateBadge state="rejected" />
      <StateBadge state={stage} />
    </span>
  )
}
