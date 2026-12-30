import { CircleOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { CopyRequest } from '@/components/CopyRequest'
import { Frame } from '@/components/Frame'
import { Badge } from '@/components/ui'
import type { Model } from '@/data/model'
import type { Unknown } from '@/data/unknown'
import { unknownPoliciesOn } from '@/rules/policies'

/** Rules of the company the app can't check yet. Without this list, someone would believe they are being checked. */
export function UnknownRules({ model, fleetId }: { model: Model; fleetId: string }) {
  const { t } = useTranslation()
  const rules = unknownPoliciesOn(model.data.policies, fleetId, model.closing.slice(0, 10))
  if (!rules.length) return null
  const items: Unknown[] = [...new Map(rules.map((p) => [p.rule, p])).values()].map((p) => ({
    kind: 'rule',
    name: p.rule,
    file: 'policies.csv',
    count: rules.filter((r) => r.rule === p.rule).length,
    sample: JSON.stringify({ rule: p.rule, value: p.value, action: p.action }),
  }))
  return (
    <Frame id="unknown-rules" title={t('unknown.rulesTitle')} text={t('unknown.rulesText')}>
      <ul className="divide-y border-b">
        {rules.map((p, i) => (
          <li key={i} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
            <div className="min-w-0 wrap-anywhere">
              <b className="font-semibold">{p.rule}</b>
              <div className="text-[13px] text-subtle-foreground">{t('unknown.value', { value: p.value })}</div>
            </div>
            <Badge tone="neutral" icon={CircleOff}>{t('unknown.unchecked')}</Badge>
          </li>
        ))}
      </ul>
      <div className="px-4 py-4">
        <CopyRequest items={items} />
      </div>
    </Frame>
  )
}
