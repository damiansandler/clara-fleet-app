import { CircleOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { CopyRequest } from '@/components/CopyRequest'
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
    <section className="grid gap-3">
      <div>
        <h2>{t('unknown.rulesTitle')}</h2>
        <p className="text-subtle-foreground">{t('unknown.rulesText')}</p>
      </div>
      <ul className="border-t">
        {rules.map((p, i) => (
          <li key={i} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b px-3 py-3 max-md:px-0">
            <div className="min-w-0 wrap-anywhere">
              <b className="font-semibold">{p.rule}</b>
              <div className="text-[13px] text-subtle-foreground">{t('unknown.value', { value: p.value })}</div>
            </div>
            <Badge tone="neutral" icon={CircleOff}>{t('unknown.unchecked')}</Badge>
          </li>
        ))}
      </ul>
      <CopyRequest items={items} />
    </section>
  )
}
