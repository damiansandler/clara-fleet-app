import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { Actions, Button, Dialog } from '@/components/ui';
import { number, requestName } from '@/lib/format';
/** Puts back on the list what is in a file that wasn't loaded: one purchase, or all of them. */
export function GiveBack({ n, id, count = 1 }) {
    const { t } = useTranslation();
    const { returnExported } = useApp();
    const [asking, setAsking] = useState(false);
    return (_jsxs(_Fragment, { children: [_jsx(Button, { variant: "secondary", size: "small", "aria-label": `${t('exports.giveBack')}: ${id ? requestName(id) : t('exports.number', { n })}`, onClick: () => setAsking(true), children: t('exports.giveBack') }), _jsxs(Dialog, { open: asking, onClose: () => setAsking(false), title: t('exports.askTitle'), closable: true, children: [_jsx("p", { children: t('exports.askText', { count, n: number(count) }) }), _jsxs(Actions, { children: [_jsx(Button, { variant: "secondary", onClick: () => setAsking(false), children: t('exports.cancel') }), _jsx(Button, { onClick: () => {
                                    setAsking(false);
                                    returnExported(n, id);
                                }, children: t('exports.giveBack') })] })] })] }));
}
