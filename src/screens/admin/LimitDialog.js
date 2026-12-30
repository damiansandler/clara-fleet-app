import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { Actions, Button, Dialog, Field, Select } from '@/components/ui';
import { money, moneyShort, number, parseNumber } from '@/lib/format';
import { inForceOn } from '@/rules/assignments';
/** Opens on one card or, without one, lets the Admin choose among those of the fleet. */
export function LimitDialog(props) {
    const { t } = useTranslation();
    return (_jsx(Dialog, { open: props.open, onClose: props.onClose, title: t('limit.title'), children: _jsx(LimitForm, { ...props }) }));
}
function LimitForm({ fleetId, cardId, onClose }) {
    const { t } = useTranslation();
    const { model, work, setLimit } = useApp();
    const cards = model.data.cards.filter((c) => c.fleetId === fleetId);
    const current = (id) => work.limits[id] ?? model.look.cards.get(id)?.limit ?? null;
    const asText = (id) => {
        const limit = current(id);
        return limit == null ? '' : number(limit);
    };
    const [chosen, setChosen] = useState(cardId ?? cards[0]?.id ?? '');
    const [text, setText] = useState(asText(chosen));
    const [tried, setTried] = useState(false);
    const value = parseNumber(text);
    const limit = current(chosen);
    const today = model.closing.slice(0, 10);
    const names = (id) => [
        ...new Set(model.data.assignments.filter((a) => a.cardId === id && inForceOn(a, today)).map((a) => a.driverName)),
    ];
    const submit = (e) => {
        e.preventDefault();
        if (!value)
            return setTried(true);
        setLimit(chosen, value);
        onClose();
    };
    return (_jsxs("form", { noValidate: true, onSubmit: submit, className: "grid gap-4", children: [_jsx(Select, { id: "limit-card", label: t('limit.card'), value: chosen, onChange: (e) => {
                    setChosen(e.target.value);
                    setText(asText(e.target.value));
                    setTried(false);
                }, children: cards.map((c) => {
                    const l = current(c.id);
                    return (_jsx("option", { value: c.id, children: [c.id, names(c.id).join(' / '), l == null ? t('limit.none') : moneyShort(l)].filter(Boolean).join(' · ') }, c.id));
                }) }), _jsx(Field, { id: "limit-value", inputMode: "decimal", autoComplete: "off", maxLength: 12, label: t('limit.value'), help: t('limit.today', { amount: limit == null ? t('limit.none') : money(limit) }), error: tried && !value ? t('limit.invalid') : undefined, value: text, onChange: (e) => setText(e.target.value) }), _jsx("p", { className: "text-subtle-foreground", children: t('limit.applies') }), _jsxs(Actions, { children: [_jsx(Button, { variant: "secondary", onClick: onClose, children: t('app.cancel') }), _jsx(Button, { type: "submit", children: t('app.save') })] })] }));
}
