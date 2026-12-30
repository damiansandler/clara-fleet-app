import { useTranslation } from 'react-i18next'
import { Select } from '@/components/ui'

/** As it goes in the address. Empty: the usual order of that list. */
export type Order = '' | 'mayor' | 'menor'

export const orderOf = (query: URLSearchParams): Order => {
  const x = query.get('orden')
  return x === 'mayor' || x === 'menor' ? x : ''
}

/** What has no amount goes last in both directions. */
export const byAmount = <T,>(order: Order, amount: (x: T) => number | null) => (a: T, b: T) => {
  const [x, y] = [amount(a), amount(b)]
  if (x == null || y == null) return Number(x == null) - Number(y == null)
  return order === 'menor' ? x - y : y - x
}

/** `first` is what the list is ordered by when nobody chooses. Without it, the highest cost goes first. */
export function CostOrder(props: { first?: 'plate' | 'date'; value: Order; onChange: (order: Order) => void; className?: string }) {
  const { t } = useTranslation()
  return (
    <Select id="cost-order" label={t('cost.sort')} className={props.className} value={props.value} onChange={(e) => props.onChange(e.target.value as Order)}>
      {props.first && <option value="">{t(`cost.order.${props.first}`)}</option>}
      <option value={props.first ? 'mayor' : ''}>{t('cost.order.high')}</option>
      <option value="menor">{t('cost.order.low')}</option>
    </Select>
  )
}
