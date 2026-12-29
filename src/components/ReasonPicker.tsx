import type { TFunction } from 'i18next'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Reason } from '@/rules/exception'
import { Field, Select } from './ui'

export const reasonText = (t: TFunction, r: Reason) => r.text || t(`why.${r.code}`)

/** Holds the reason being chosen. `read` returns it, or shows what is missing. */
export function useReason() {
  const [code, setCode] = useState('')
  const [text, setText] = useState('')
  const [tried, setTried] = useState(false)
  const read = (): Reason | null => {
    const clean = text.trim()
    if (code && (code !== 'other' || clean)) return code === 'other' ? { code, text: clean } : { code }
    setTried(true)
    return null
  }
  return { code, setCode, text, setText, tried, read }
}

/** A few common reasons and, for the rest, the person's own words. */
export function ReasonPicker(props: { id: string; options: string[]; reason: ReturnType<typeof useReason>; phone?: boolean }) {
  const { t } = useTranslation()
  const { code, setCode, text, setText, tried } = props.reason
  const missing = tried && !code
  return (
    <div className="grid gap-3">
      <div className="grid gap-1.5">
        <Select
          id={props.id}
          label={t('why.label')}
          value={code}
          aria-invalid={missing || undefined}
          aria-describedby={missing ? `${props.id}-note` : undefined}
          className={props.phone ? '[&_select]:h-12 [&_select]:text-base' : undefined}
          onChange={(e) => setCode(e.target.value)}
        >
          <option value="">{t('why.choose')}</option>
          {[...props.options, 'other'].map((o) => (
            <option key={o} value={o}>
              {t(`why.${o}`)}
            </option>
          ))}
        </Select>
        {missing && (
          <small id={`${props.id}-note`} className="text-[13px] text-destructive">
            {t('why.need')}
          </small>
        )}
      </div>
      {code === 'other' && (
        <Field
          id={`${props.id}-text`}
          phone={props.phone}
          label={t('why.text')}
          maxLength={140}
          autoComplete="off"
          error={tried && !text.trim() ? t('why.needText') : undefined}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      )}
    </div>
  )
}
