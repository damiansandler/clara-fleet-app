import { Check, Send } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { Button } from '@/components/ui'
import type { Purchase } from '@/data/model'
import { waitsFor } from '@/closing/pending'

/** For a purchase with no receipt: asks the driver for it. The message is simulated. */
export function AskReceipt({ purchase }: { purchase: Purchase }) {
  const { t } = useTranslation()
  const { model, work, askReceipt } = useApp()
  const asked = work.receiptAsks.includes(purchase.op.id)
  const driverId = purchase.op.request?.driverId
  if (waitsFor(purchase) !== 'documents' || purchase.op.receipt || !driverId) return null
  const driver = model.data.assignments.find((a) => a.driverId === driverId)?.driverName ?? driverId
  return asked ? (
    <span role="status" className="inline-flex items-center gap-1 text-[13px] font-semibold text-success">
      <Check className="size-4" aria-hidden />
      {t('receipt.asked', { driver })}
    </span>
  ) : (
    <Button
      variant="secondary"
      size="small"
      aria-label={t('receipt.askOf', { id: purchase.op.id })}
      onClick={(e) => {
        // The whole row opens the purchase.
        e.stopPropagation()
        askReceipt(purchase.op.id)
      }}
    >
      <Send className="size-4" strokeWidth={1.5} aria-hidden />
      {t('receipt.ask')}
    </Button>
  )
}
