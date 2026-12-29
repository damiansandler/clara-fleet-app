import { type FormEvent, type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { Actions, Button, Dialog, Field, LinkButton, Select } from '@/components/ui'
import type { Fleet } from '@/data/types'
import { moneyShort, number, parseNumber } from '@/lib/format'
import { originalValue, outOfOrder, problemWith } from '@/rules/changes'
import { EDITABLE, fleetsWithRules, type RuleCode } from '@/rules/overview'
import { actionOf, policiesOn, policyOn } from '@/rules/policies'

export const showRuleValue = (rule: string, value: number) =>
  rule === 'manager_approval_above_brl' ? moneyShort(value) : rule.includes('_pct') ? `${number(value)}%` : number(value)

interface Props {
  code: RuleCode
  fleet: Fleet
  onClose: () => void
}

export function RuleDialog(props: Omit<Props, 'code'> & { code: RuleCode | null }) {
  const { t } = useTranslation()
  const { code } = props
  return (
    <Dialog
      open={code != null}
      onClose={props.onClose}
      title={code ? t('rules.changeOf', { rule: t(`rules.name.${code}`) }) : ''}
    >
      {code === 'blocked-site' ? <StationForm {...props} code={code} /> : code && <ValueForm {...props} code={code} />}
    </Dialog>
  )
}

/** Other fleets, none chosen beforehand, with what each one has today. */
function OtherFleets(props: {
  fleets: { fleet: Fleet; today: string; off?: string }[]
  chosen: string[]
  onChange: (ids: string[]) => void
}) {
  const { t } = useTranslation()
  if (!props.fleets.length) return null
  return (
    <fieldset className="grid gap-1">
      <legend className="mb-1 text-[13px] font-semibold">{t('ruleEdit.others')}</legend>
      {props.fleets.map(({ fleet, today, off }) => (
        <label key={fleet.id} className="flex min-h-10 cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-accent has-disabled:cursor-default has-disabled:text-subtle-foreground max-md:min-h-11">
          <input
            type="checkbox"
            className="size-[18px] shrink-0 accent-link"
            disabled={!!off}
            checked={!off && props.chosen.includes(fleet.id)}
            onChange={(e) =>
              props.onChange(e.target.checked ? [...props.chosen, fleet.id] : props.chosen.filter((id) => id !== fleet.id))
            }
          />
          <span className="min-w-0 flex-1">{fleet.name}</span>
          <span className="text-[13px] text-subtle-foreground tabular-nums">{off ?? t('ruleEdit.today', { value: today })}</span>
        </label>
      ))}
    </fieldset>
  )
}

const Note = ({ children }: { children: ReactNode }) => <p className="text-subtle-foreground">{children}</p>

function ValueForm({ code, fleet, onClose }: Props) {
  const { t } = useTranslation()
  const { model, original, setRules } = useApp()
  const today = model.closing.slice(0, 10)
  const value = (fleetId: string, rule: string) => originalValue(model.data.policies, fleetId, rule, today)
  const inFiles = (rule: string) => originalValue(original.data.policies, fleet.id, rule, today)
  // Another dataset can bring only one of the two limits.
  const rules = (EDITABLE[code] ?? []).filter((r) => value(fleet.id, r) != null)
  const [texts, setTexts] = useState(() => Object.fromEntries(rules.map((r) => [r, number(value(fleet.id, r)!)])))
  const [others, setOthers] = useState<string[]>([])
  const [tried, setTried] = useState(false)

  const typed = Object.fromEntries(rules.map((r) => [r, parseNumber(texts[r])]))
  const crossed = outOfOrder(typed.km_per_l_min_pct ?? null, typed.km_per_l_max_pct ?? null)
  const error = (rule: string) => {
    if (!tried) return undefined
    const problem = problemWith(rule, typed[rule]) ?? (crossed ? 'order' : null)
    return problem ? t(`ruleEdit.${problem}`) : undefined
  }
  const changed = rules.some((r) => value(fleet.id, r) !== inFiles(r))
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (crossed || rules.some((r) => problemWith(r, typed[r]))) return setTried(true)
    setRules([fleet.id, ...others], typed as Record<string, number>)
    onClose()
  }
  const fleets = fleetsWithRules(model)
    .filter((f) => f.id !== fleet.id && rules.every((r) => value(f.id, r) != null))
    .map((f) => ({ fleet: f, today: rules.map((r) => showRuleValue(r, value(f.id, r)!)).join(' – ') }))

  return (
    <form noValidate onSubmit={submit} className="grid gap-4">
      <p>{t('ruleEdit.in', { fleet: fleet.name })}</p>
      {rules.map((r) => (
        <Field
          key={r}
          id={`rule-value-${r}`}
          inputMode="decimal"
          autoComplete="off"
          maxLength={10}
          label={t(`ruleEdit.label.${r}`)}
          help={t('ruleEdit.inFiles', { value: showRuleValue(r, inFiles(r)!) })}
          error={error(r)}
          value={texts[r]}
          onChange={(e) => setTexts({ ...texts, [r]: e.target.value })}
        />
      ))}
      {changed && (
        <LinkButton
          className="justify-self-start"
          onClick={() => {
            setRules([fleet.id], Object.fromEntries(rules.map((r) => [r, inFiles(r)!])))
            onClose()
          }}
        >
          {t('ruleEdit.original')}
        </LinkButton>
      )}
      <OtherFleets fleets={fleets} chosen={others} onChange={setOthers} />
      <Note>{t('ruleEdit.applies')}</Note>
      <Actions>
        <Button variant="secondary" onClick={onClose}>
          {t('app.cancel')}
        </Button>
        <Button type="submit">{t('app.save')}</Button>
      </Actions>
    </form>
  )
}

function StationForm({ fleet, onClose }: Props) {
  const { t } = useTranslation()
  const { model, setStations } = useApp()
  const today = model.closing.slice(0, 10)
  const policies = model.data.policies
  const blockedIn = (fleetId: string, siteId: string) =>
    policiesOn(policies, fleetId, 'blocked_site', today).some((p) => p.value === siteId)
  // Blocked first, then the cities where the fleet buys, then the rest.
  const cities = new Set(
    model.purchases.filter((p) => p.op.fleetId === fleet.id).map((p) => model.look.sites.get(p.op.siteId)?.city),
  )
  const order = (id: string, city: string) => (blockedIn(fleet.id, id) ? 0 : cities.has(city) ? 1 : 2)
  const stations = model.data.sites
    .filter((s) => s.type !== 'tank')
    .sort((a, b) => order(a.id, a.city) - order(b.id, b.city) || a.name.localeCompare(b.name))
  const [siteId, setSiteId] = useState(stations[0]?.id ?? '')
  const [others, setOthers] = useState<string[]>([])
  const blocked = blockedIn(fleet.id, siteId)
  const state = (is: boolean) => t(is ? 'ruleEdit.blocked' : 'ruleEdit.allowed')
  const existing = policyOn(policies, fleet.id, 'blocked_site', today)
  const effect = t(`ruleEdit.effect-${existing ? actionOf(existing) : 'reject'}`)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (siteId) setStations([fleet.id, ...others], { [siteId]: !blocked })
    onClose()
  }
  return (
    <form noValidate onSubmit={submit} className="grid gap-4">
      <p>{t('ruleEdit.in', { fleet: fleet.name })}</p>
      <Select
        id="rule-station"
        label={t('ruleEdit.station')}
        value={siteId}
        onChange={(e) => {
          setSiteId(e.target.value)
          setOthers([])
        }}
      >
        {stations.map((s) => (
          <option key={s.id} value={s.id}>
            {[s.name, !s.name.includes(s.city) && s.city, blockedIn(fleet.id, s.id) && state(true)].filter(Boolean).join(' · ')}
          </option>
        ))}
      </Select>
      <p>{blocked ? t('ruleEdit.willAllow') : t('ruleEdit.willBlock', { effect })}</p>
      <OtherFleets
        fleets={fleetsWithRules(model)
          .filter((f) => f.id !== fleet.id)
          .map((f) => ({
            fleet: f,
            today: state(blockedIn(f.id, siteId)),
            off: blockedIn(f.id, siteId) === blocked ? undefined : t('ruleEdit.same'),
          }))}
        chosen={others}
        onChange={setOthers}
      />
      <Note>{t('ruleEdit.applies')}</Note>
      <Actions>
        <Button variant="secondary" onClick={onClose}>
          {t('app.cancel')}
        </Button>
        <Button type="submit" disabled={!siteId}>
          {t(blocked ? 'ruleEdit.allow' : 'ruleEdit.block')}
        </Button>
      </Actions>
    </form>
  )
}

