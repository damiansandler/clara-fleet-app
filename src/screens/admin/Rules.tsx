import type { TFunction } from 'i18next'
import { Ban, Bell } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { BackLink } from '@/components/BackLink'
import { Frame, HEAD, ROW, TABLE, TH } from '@/components/Frame'
import { Named } from '@/components/Tip'
import { Alert, Badge, Button, LinkButton, linkStyle, Select } from '@/components/ui'
import type { Model } from '@/data/model'
import { cn } from '@/lib/cn'
import { day, list, longDate, money, moneyShort, number, word } from '@/lib/format'
import { go, href, returnPath, useRoute, withReturn } from '@/lib/router'
import { changeKey, originalValue } from '@/rules/changes'
import type { FindingCode } from '@/rules/decide'
import { EXCEPTIONS } from '@/rules/exception'
import { EDITABLE, fleetsWithRules, GROUPS, type RuleCode, type RuleGroup, type RuleRow, rulesOf } from '@/rules/overview'
import { policiesOn } from '@/rules/policies'
import { SectionTitle } from './Kind'
import { Layout } from './Layout'
import { LimitDialog } from './LimitDialog'
import { RuleDialog, showRuleValue } from './RuleDialog'
import { UnknownRules } from './UnknownRules'

export function Rules({ fleetId, rule }: { fleetId: string; rule: string }) {
  const { t } = useTranslation()
  const back = returnPath(useRoute().query)
  const { model, original, work, resetLimits, setStations } = useApp()
  const [editing, setEditing] = useState<RuleCode | null>(null)
  const fleets = fleetsWithRules(model)
  const fleet = fleets.find((f) => f.id === fleetId) ?? fleets[0]

  useEffect(() => {
    if (rule) document.getElementById(`rule-${rule}`)?.scrollIntoView({ block: 'center' })
  }, [rule])

  if (!fleet) {
    return (
      <Layout section="rules">
        <SectionTitle of="rules" />
        <p>{t('rules.noFleets')}</p>
      </Layout>
    )
  }

  const rows = rulesOf(model, fleet.id)
  const changed = model.data.cards.filter((c) => c.fleetId === fleet.id && c.id in work.limits)
  const today = model.closing.slice(0, 10)
  const files = original.data.policies
  /** What the rule said in the files, if the Admin changed it */
  const before = (code: RuleCode) => {
    if (code === 'blocked-site') {
      const touched = model.data.sites.some((s) => changeKey(fleet.id, s.id) in work.rules.sites)
      if (!touched) return null
      const sites = policiesOn(files, fleet.id, 'blocked_site', today)
      return list(sites.map((p) => model.look.sites.get(p.value)?.name ?? p.value)) || t('rules.none')
    }
    const rules = EDITABLE[code] ?? []
    if (!rules.some((r) => changeKey(fleet.id, r) in work.rules.values)) return null
    return rules
      .flatMap((r) => {
        const value = originalValue(files, fleet.id, r, today)
        return value == null ? [] : [showRuleValue(r, value)]
      })
      .join(' – ')
  }
  const resetStations = () =>
    setStations(
      [fleet.id],
      Object.fromEntries(
        model.data.sites
          .filter((s) => changeKey(fleet.id, s.id) in work.rules.sites)
          .map((s) => [s.id, policiesOn(files, fleet.id, 'blocked_site', today).some((p) => p.value === s.id)]),
      ),
    )
  const table = (group: RuleGroup) => {
    const own = rows.filter((r) => GROUPS[group].includes(r.code))
    return own.length > 0 && (
    <Frame key={group} id={`group-${group}`} title={<Named name={t(`rules.group.${group}`)} tip={`group-${group}`} />} aside={<span className="text-[13px] text-subtle-foreground tabular-nums">{t('rules.count', { count: own.length, n: number(own.length) })}</span>}>
      <table className={cn(TABLE, 'table-fixed')}>
        <thead className="max-md:hidden">
          <tr className={HEAD}>
            <th className={cn(TH, 'w-[24%]')}>{t('rules.rule')}</th>
            <th className={TH}>{t('rules.what')}</th>
            <th className={cn(TH, 'w-32')}><Named name={t('rules.does')} tip="ruleDoes" /></th>
            <th className={cn(TH, 'w-44 whitespace-normal')}><Named name={t('rules.exception')} tip="ruleException" /></th>
            <th className={cn(TH, 'w-32')}>
              <span className="sr-only">{t('rules.change')}</span>
            </th>
          </tr>
        </thead>
        <tbody className="max-md:block">
          {own.map((r) => {
              const { what, note, link } = describe(t, r, model, fleet.id, work.limits)
              const edited = before(r.code)
              const canChange = r.code === 'card-limit' || r.code === 'blocked-site' || r.code in EDITABLE
              return (
                <tr
                  key={r.code}
                  id={`rule-${r.code}`}
                  className={cn(
                    ROW, 'max-md:gap-2 md:[&>td]:px-4 md:[&>td]:py-3',
                    r.code === rule && 'bg-accent md:[&>td:first-child]:shadow-[inset_4px_0_#0853b6]',
                  )}
                >
                  <td>
                    <b className="font-semibold"><Named name={t(`rules.name.${r.code}`)} tip={`rule-${r.code}`} /></b>
                    {r.source === 'app' && <div className="text-[13px] text-subtle-foreground">{t('rules.byApp')}</div>}
                  </td>
                  <td>
                    {what}
                    {link && (
                      <div className="text-[13px]">
                        <a href={href(withReturn(link.path))} className={linkStyle}>{link.text}</a>
                      </div>
                    )}
                    {edited != null ? (
                      <div className="text-[13px] font-medium text-info">
                        {t('rules.edited', { value: edited })}
                        {r.code === 'blocked-site' && (
                          <LinkButton className="ml-2" onClick={resetStations}>
                            {t('ruleEdit.original')}
                          </LinkButton>
                        )}
                      </div>
                    ) : (
                      note && <div className="text-[13px] text-subtle-foreground">{note}</div>
                    )}
                  </td>
                  <td>
                    {r.action === 'reject' ? (
                      <Badge tone="destructive" icon={Ban}>{t('rules.rejects')}</Badge>
                    ) : (
                      <Badge tone="warning" icon={Bell}>{t('rules.warns')}</Badge>
                    )}
                  </td>
                  <td className={r.action === 'warn' ? 'text-subtle-foreground max-md:hidden' : undefined}>
                    <span className="text-[13px] text-subtle-foreground md:hidden">{t('rules.exception')} </span>
                    {t(r.action === 'warn' ? 'rules.notNeeded' : EXCEPTIONS.includes(r.code as FindingCode) ? 'rules.yes' : 'rules.no')}
                  </td>
                  <td className="md:text-right">
                    {canChange && (
                      <Button
                        variant="secondary"
                        size="small"
                        aria-label={r.code === 'card-limit' ? t('rules.changeLimit') : t('rules.changeOf', { rule: t(`rules.name.${r.code}`) })}
                        onClick={() => setEditing(r.code)}
                      >
                        {t('rules.change')}
                      </Button>
                    )}
                  </td>
                </tr>
              )
            })}
        </tbody>
      </table>
    </Frame>
    )
  }

  return (
    <Layout section="rules">
      <div className="grid gap-2">
        {back && <BackLink path="admin/reglas" name="" />}
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="flex-[1_1_300px]">
            <SectionTitle of="rules" />
            <p className="text-subtle-foreground">{t('rules.intro')}</p>
          </div>
          <Select
            id="rules-fleet"
            label={t('period.fleet')}
            className="max-md:w-full"
            value={fleet.id}
            onChange={(e) => go(`admin/reglas?${new URLSearchParams({ flota: e.target.value, ...(back && { volver: back }) })}`)}
          >
            {fleets.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <ul className="flex flex-wrap gap-x-6 gap-y-2 text-subtle-foreground">
        <li className="flex flex-wrap items-center gap-2"><Badge tone="destructive" icon={Ban}>{t('rules.rejects')}</Badge> {t('rules.rejectText')}</li>
        <li className="flex flex-wrap items-center gap-2"><Badge tone="warning" icon={Bell}>{t('rules.warns')}</Badge> {t('rules.warnText')}</li>
      </ul>
      {(Object.keys(GROUPS) as RuleGroup[]).map(table)}
      <UnknownRules key={fleet.id} model={model} fleetId={fleet.id} />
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
      <LimitDialog fleetId={fleet.id} open={editing === 'card-limit'} onClose={() => setEditing(null)} />
      <RuleDialog code={editing === 'card-limit' ? null : editing} fleet={fleet} onClose={() => setEditing(null)} />
    </Layout>
  )
}

/** The rule in words, with the value it has in the data. */
function describe(t: TFunction, r: RuleRow, model: Model, fleetId: string, limits: Record<string, number>): { what: string; note?: string; link?: { path: string; text: string } } {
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
      return { what: list((r.items ?? []).map((i) => i.name)) || t('rules.none') }
    // The rule says what it controls. Which ones are blocked or retired is seen, and changed, in their own list.
    case 'card-blocked':
    case 'vehicle-retired': {
      const count = r.items?.length ?? 0
      const cards = r.code === 'card-blocked'
      const path = `admin/${cards ? 'tarjetas' : 'vehiculos'}?${new URLSearchParams({ flota: fleetId, estado: cards ? 'bloqueada' : 'retirado' })}`
      return {
        what: text(r.code),
        note: count ? undefined : t(cards ? 'rules.none' : 'rules.noneVehicle'),
        link: count ? { path, text: text(cards ? 'cardsHere' : 'vehiclesHere', { count, n: number(count) }) } : undefined,
      }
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
