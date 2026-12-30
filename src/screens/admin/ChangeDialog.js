import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { ReasonPicker, reasonText, useReason } from '@/components/ReasonPicker';
import { Actions, Button, Dialog, Field } from '@/components/ui';
import { dayHour } from '@/lib/format';
/** Changes the state of a vehicle or a card, always with a reason. */
function ChangeForm(props) {
    const { t } = useTranslation();
    const { model } = useApp();
    const today = model.closing.slice(0, 10);
    const [day, setDay] = useState(today);
    const reason = useReason();
    const bad = !day || day > today;
    const submit = (e) => {
        e.preventDefault();
        const why = reason.read();
        if (!why || bad)
            return;
        props.onConfirm(why, day);
        props.onClose();
    };
    return (_jsxs("form", { noValidate: true, onSubmit: submit, className: "grid gap-4", children: [_jsx("p", { className: "text-subtle-foreground", children: props.text }), props.date && (_jsx(Field, { id: "change-day", type: "date", label: props.date, max: today, value: day, error: bad ? t('change.badDay') : undefined, onChange: (e) => setDay(e.target.value) })), _jsx(ReasonPicker, { id: "change-why", options: props.options, reason: reason }), _jsxs(Actions, { children: [_jsx(Button, { variant: "secondary", onClick: props.onClose, children: t('app.cancel') }), _jsx(Button, { type: "submit", children: props.confirm })] })] }));
}
export function RetireDialog({ vehicleId, retired, open, onClose }) {
    const { t } = useTranslation();
    const { model, setRetired } = useApp();
    const what = retired ? 'activate' : 'retire';
    const plate = model.look.vehicles.get(vehicleId)?.plate ?? vehicleId;
    return (_jsx(Dialog, { open: open, onClose: onClose, title: t(`change.${what}Title`, { plate }), children: _jsx(ChangeForm, { text: t(`change.${what}Text`), options: retired ? ['back-in-use', 'data-error'] : ['sold', 'no-repair', 'not-used'], date: retired ? undefined : t('change.since'), confirm: t(`change.${what}`), onConfirm: (reason, day) => setRetired(vehicleId, retired ? null : day, reason), onClose: onClose }) }));
}
export function BlockDialog({ cardId, blocked, open, onClose }) {
    const { t } = useTranslation();
    const { setCardBlocked } = useApp();
    const what = blocked ? 'unblock' : 'block';
    return (_jsx(Dialog, { open: open, onClose: onClose, title: t(`change.${what}Title`, { card: cardId }), children: _jsx(ChangeForm, { text: t(`change.${what}Text`), options: blocked ? ['card-found', 'data-error'] : ['no-permission', 'card-lost', 'not-used'], confirm: t(`change.${what}`), onConfirm: (reason) => setCardBlocked(cardId, !blocked, reason), onClose: onClose }) }));
}
/** Who made the change, when and why. */
export function ChangedBy({ change }) {
    const { t } = useTranslation();
    if (!change)
        return null;
    return (_jsx("p", { className: "text-[13px] text-subtle-foreground", children: t('change.record', { reason: reasonText(t, change.reason), who: t('bar.admin'), date: dayHour(change.at) }) }));
}
