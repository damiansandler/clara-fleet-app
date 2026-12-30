import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Field, Select } from './ui';
export const reasonText = (t, r) => r.text || t(`why.${r.code}`);
/** Holds the reason being chosen. `read` returns it, or shows what is missing. */
export function useReason() {
    const [code, setCode] = useState('');
    const [text, setText] = useState('');
    const [tried, setTried] = useState(false);
    const read = () => {
        const clean = text.trim();
        if (code && (code !== 'other' || clean))
            return code === 'other' ? { code, text: clean } : { code };
        setTried(true);
        return null;
    };
    return { code, setCode, text, setText, tried, read };
}
/** A few common reasons and, for the rest, the person's own words. */
export function ReasonPicker(props) {
    const { t } = useTranslation();
    const { code, setCode, text, setText, tried } = props.reason;
    const missing = tried && !code;
    return (_jsxs("div", { className: "grid gap-3", children: [_jsxs("div", { className: "grid gap-1.5", children: [_jsxs(Select, { id: props.id, label: t('why.label'), value: code, "aria-invalid": missing || undefined, "aria-describedby": missing ? `${props.id}-note` : undefined, className: props.phone ? '[&_select]:h-12 [&_select]:text-base' : undefined, onChange: (e) => setCode(e.target.value), children: [_jsx("option", { value: "", children: t('why.choose') }), [...props.options, 'other'].map((o) => (_jsx("option", { value: o, children: t(`why.${o}`) }, o)))] }), missing && (_jsx("small", { id: `${props.id}-note`, className: "text-[13px] text-destructive", children: t('why.need') }))] }), code === 'other' && (_jsx(Field, { id: `${props.id}-text`, phone: props.phone, label: t('why.text'), maxLength: 140, autoComplete: "off", error: tried && !text.trim() ? t('why.needText') : undefined, value: text, onChange: (e) => setText(e.target.value) }))] }));
}
