import type { TFunction } from 'i18next'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { Alert, Button, LinkButton, linkStyle, Select } from '@/components/ui'
import type { Model } from '@/data/model'
import { cn } from '@/lib/cn'
import { day, dayHour, list, longDate, money, moneyShort, number, word } from '@/lib/format'
import { go, href } from '@/lib/router'
import { fleetsWithRules, type RuleRow, rulesOf } from '@/rules/overview'
import { Layout } from './Layout'
import { LimitDialog } from './LimitDialog'

export function Rules({ fleetId, rule, from }: { fleetId: string; rule: string; from: string }) {
  const { t } = useTranslation()
  const { model, work, resetLimits } = useApp()
  const [editing, setEditing] = useState(false)
  const fleets = fleetsWithRules(model)
  const fleet = fleets.find((f) => f.id === fleetId) ?? fleets[0]

  useEffect(() => {
    if (rule) document.getElementById(`rule-${rule}`)?.scrollIntoView({ block: 'center' })
  }, [rule])

  if (!fleet) {
    return (
      <Layout section="rules">
        <h1 tabIndex={-1}>{t('nav.rules')}</h1>
        <p>{t('rules.noFleets')}</p>
      </Layout>
    )
  }

  const rows = rulesOf(model, fleet.id)
  const changed = model.data.cards.filter((c) => c.fleetId === fleet.id && c.id in work.limits)
  const table = (action: RuleRow['action']) => (
    <section>
      <h2>{t(`rules.${action}`)}</h2>
      <p className="text-subtle-foreground">{t(`rules.${action}Text`)}</p>
      <table className="mt-1 w-full border-collapse max-md:mt-3 max-md:block">
        <thead className="max-md:hidden">
          <tr className="border-b text-left text-xs text-muted-foreground">
            <th className="w-[32%] p-3 font-semibold">{t('rules.rule')}</th>
            <th className="p-3 font-semibold">{t('rules.what')}</th>
            <th className="w-32 p-3">
              <span className="sr-only">{t('rules.change')}</span>
            </th>
          </tr>
        </thead>
        <tbody className="max-md:grid max-md:gap-2">
          {rows
            .filter((r) => r.action === action)
            .map((r) => {
              const { what, note } = describe(t, r, model, fleet.id, work.limits)
              return (
                <tr
                  key={r.code}
                  id={`rule-${r.code}`}
                  className={cn(
                    'max-md:grid max-md:gap-2 max-md:rounded-xl max-md:border max-md:px-4 max-md:py-3.5 md:border-b md:[&>td]:px-3 md:[&>td]:py-3',
                    r.code === rule && 'bg-accent md:[&>td:first-child]:shadow-[inset_4px_0_#00adb1]',
                  )}
                >
                  <td>
                    <b className="font-semibold">{t(`rules.name.${r.code}`)}</b>
                    {r.source === 'app' && <div className="text-[13px] text-subtle-foreground">{t('rules.byApp')}</div>}
                    {r.code === rule && from && (
                      <div className="text-[13px] text-subtle-foreground">{t('rules.caseOf', { id: from })}</div>
                    )}
                  </td>
                  <td>
                    {what}
                    {note && <div className="text-[13px] text-subtle-foreground">{note}</div>}
                  </td>
                  <td className="md:text-right">
                    {r.code === 'card-limit' && (
                      <Button variant="secondary" size="small" aria-label={t('rules.changeLimit')} onClick={() => setEditing(true)}>
                        {t('rules.change')}
                      </Button>
                    )}
                  </td>
                </tr>
              )
            })}
        </tbody>
      </table>
    </section>
  )

  return (
    <Layout section="rules">
      <div className="grid gap-2">
        {from && (
          <a href={href(`admin/cargas/${encodeURIComponent(from)}`)} className={cn(linkStyle, 'justify-self-start')}>
            {t('rules.backTo', { id: from })}
          </a>
        )}
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="flex-[1_1_300px]">
            <h1 tabIndex={-1}>{t('nav.rules')}</h1>
            <p className="text-subtle-foreground">{t('rules.intro')}</p>
          </div>
          <Select
            id="rules-fleet"
            label={t('period.fleet')}
            className="max-md:w-full"
            value={fleet.id}
            onChange={(e) => go(`admin/reglas?flota=${encodeURIComponent(e.target.value)}`)}
          >
            {fleets.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </Select>
        </div>
      </div>
      {table('reject')}
      {table('warn')}
      {changed.length > 0 && (
        <Alert tone="info" title={t('rules.changed', { count: changed.length, n: number(changed.length) })}>
          {changed.map((c) => (
            <p key={c.id}>
              {t('rules.changedItem', {
                card: c.id,
                now: money(work.limits[c.id]),
                before: c.limit == null ? t('limit.none') : money(c.limit),
              })}
            </p>
          ))}
          <LinkButton className="justify-self-start" onClick={() => resetLimits(changed.map((c) => c.id))}>
            {t('rules.original')}
          </LinkButton>
        </Alert>
      )}
      <p className="text-subtle-foreground">{t('rules.footer', { date: longDate(model.closing) })}</p>
      <LimitDialog fleetId={fleet.id} open={editing} onClose={() => setEditing(false)} />
    </Layout>
  )
}

/** The rule in words, with the value it has in the data. */
function describe(t: TFunction, r: RuleRow, model: Model, fleetId: string, limits: Record<string, number>) {
  const text = (key: string, values?: object) => t(`rules.text.${key}`, { ...values })
  const isMoney = r.code === 'high-amount'
  const value = r.value == null ? '' : isMoney ? moneyShort(r.value) : number(r.value)
  const since =
    r.since && r.before != null
      ? t('rules.since', { date: day(r.since), value: isMoney ? moneyShort(r.before) : number(r.before) })
      : ''

  switch (r.code) {
    case 'card-limit': {
      const groups = new Map<number | null, number>()
      for (const c of model.data.cards) {
        if (c.fleetId !== fleetId) continue
        const limit = limits[c.id] ?? c.limit
        groups.set(limit, (groups.get(limit) ?? 0) + 1)
      }
      const note = [...groups]
        .sort((a, b) => b[1] - a[1] || (b[0] ?? 0) - (a[0] ?? 0))
        .map(([limit, count]) =>
          limit == null
            ? text('cardsNoLimit', { count, n: number(count) })
            : text('cards', { count, n: number(count), amount: moneyShort(limit) }),
        )
      return { what: text('card-limit'), note: list(note) }
    }
    case 'blocked-site':
    case 'card-blocked':
    case 'vehicle-retired': {
      const items = (r.items ?? []).map((i) => (i.since ? t('rules.item', { name: i.name, date: dayHour(i.since) }) : i.name))
      return { what: items.length ? items.join('; ') : t(r.code === 'vehicle-retired' ? 'rules.noneVehicle' : 'rules.none') }
    }
    case 'category':
      return {
        what: r.items?.length ? text('category', { list: list(r.items.map((i) => word('category', i.name))) }) : text('categoryAny'),
      }
    case 'tank-liters':
      return { what: r.value === 100 ? text('tank-liters-full') : text('tank-liters', { value }), note: since }
    case 'distance':
      return {
        what: text('distance', { value }),
        note: [r.extra == null ? '' : text('distanceAge', { value: number(r.extra) }), since].filter(Boolean).join(' '),
      }
    case 'efficiency': {
      const [min, max] = [r.value, r.extra].map((n) => (n == null ? null : number(n)))
      return { what: text(min && max ? 'efficiencyBoth' : min ? 'efficiencyMin' : 'efficiencyMax', { min, max }) }
    }
    case 'price':
      return { what: text('price'), note: text('priceNote') }
    case 'tank-tolerance':
      return { what: text('tank-tolerance', { value }), note: [text('tank-toleranceNote'), since].filter(Boolean).join(' ') }
    default:
      return { what: text(r.code, { value }), note: since }
  }
}
