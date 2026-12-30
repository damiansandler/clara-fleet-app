import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { Button, Card } from '@/components/ui';
import { dateRange } from '@/lib/format';
import { go } from '@/lib/router';
/** Nothing in the dates chosen: it says which dates have data and takes you there. */
export function NoData({ title }) {
    const { t } = useTranslation();
    const { model, view, setView, work } = useApp();
    const { period: all } = model;
    // Files without any purchase: the dates have nothing to do with it.
    if (!model.purchases.length) {
        const some = work.requests.length > 0;
        return (_jsxs(Card, { className: "grid justify-items-start gap-3", children: [_jsxs("div", { children: [_jsx("b", { className: "font-semibold", children: t(some ? 'period.onlyRequests' : 'period.noPurchases') }), _jsx("p", { className: "text-subtle-foreground", children: t(some ? 'period.onlyRequestsText' : 'period.noPurchasesText') })] }), !some && _jsx(Button, { variant: "secondary", onClick: () => go('conductor'), children: t('entry.enterDriver') })] }));
    }
    const { from, to } = view.period;
    const away = to < all.from || from > all.to;
    const complete = from <= all.from && to >= all.to;
    return (_jsxs(Card, { className: "grid justify-items-start gap-3", children: [_jsxs("div", { children: [_jsx("b", { className: "font-semibold", children: away || !title ? t(away ? 'period.noData' : 'dashboard.empty') : title }), _jsx("p", { className: "text-subtle-foreground", children: t('period.available', { range: dateRange(all.from, all.to) }) })] }), !complete && (_jsx(Button, { variant: "secondary", onClick: () => setView({ period: all }), children: t('period.seeAllData') }))] }));
}
