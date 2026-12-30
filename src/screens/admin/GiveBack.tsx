import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { Actions, Button, Dialog } from '@/components/ui'
import { number, requestName } from '@/lib/format'

/** Puts back on the list what is in a file that wasn't loaded: one purchase, or all of them. */
export function GiveBack({ n, id, count = 1 }: { n: number; id?: string; count?: number }) {
  const { t } = useTranslation()
  const { returnExported } = useApp()
  const [asking, setAsking] = useState(false)
  return (
    <>
      <Button
        variant="secondary"
        size="small"
        aria-label={`${t('exports.giveBack')}: ${id ? requestName(id) : t('exports.number', { n })}`}
        onClick={() => setAsking(true)}
      >
        {t('exports.giveBack')}
      </Button>
      <Dialog open={asking} onClose={() => setAsking(false)} title={t('exports.askTitle')} closable>
        <p>{t('exports.askText', { count, n: number(count) })}</p>
        <Actions>
          <Button variant="secondary" onClick={() => setAsking(false)}>{t('exports.cancel')}</Button>
          <Button
            onClick={() => {
              setAsking(false)
              returnExported(n, id)
            }}
          >
            {t('exports.giveBack')}
          </Button>
        </Actions>
      </Dialog>
    </>
  )
}
