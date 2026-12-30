import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, InfoTip } from '@/components/ui'
import type { Unknown } from '@/data/unknown'
import { changeRequest } from '@/lib/change-request'

/** Copies the request for a change. Where the browser doesn't let it, the text is shown to copy it by hand. */
export function CopyRequest({ items }: { items: Unknown[] }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState<boolean | null>(null)
  const text = changeRequest(t, items)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  return (
    <div className="grid justify-items-start gap-2">
      <div className="flex items-center gap-1">
        <Button variant="secondary" size="small" onClick={copy}>
          {t('unknown.copy')}
        </Button>
        <InfoTip what={t('unknown.copy')}>{t('unknown.copyTip')}</InfoTip>
      </div>
      <p role="status" className="text-[13px] text-subtle-foreground">
        {t(copied == null ? 'unknown.copyHelp' : copied ? 'unknown.copied' : 'unknown.notCopied')}
      </p>
      {copied === false && (
        <textarea
          readOnly
          aria-label={t('unknown.copy')}
          value={text}
          className="h-48 w-full resize-none rounded-md border bg-card p-3 font-mono text-xs"
        />
      )}
    </div>
  )
}
