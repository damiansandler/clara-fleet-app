import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Check, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { Button } from '@/components/ui';
import { waitsFor } from '@/closing/pending';
/** For a purchase with no receipt: asks the driver for it. The message is simulated. */
export function AskReceipt({ purchase }) {
    const { t } = useTranslation();
    const { model, work, askReceipt } = useApp();
    const asked = work.receiptAsks.includes(purchase.op.id);
    const driverId = purchase.op.request?.driverId;
    if (waitsFor(purchase) !== 'documents' || purchase.op.receipt || !driverId)
        return null;
    const driver = model.data.assignments.find((a) => a.driverId === driverId)?.driverName ?? driverId;
    return asked ? (_jsxs("span", { role: "status", className: "inline-flex items-center gap-1 text-[13px] font-semibold text-success", children: [_jsx(Check, { className: "size-4", "aria-hidden": true }), t('receipt.asked', { driver })] })) : (_jsxs(Button, { variant: "secondary", size: "small", "aria-label": t('receipt.askOf', { id: purchase.op.id }), onClick: (e) => {
            // The whole row opens the purchase.
            e.stopPropagation();
            askReceipt(purchase.op.id);
        }, children: [_jsx(Send, { className: "size-4", strokeWidth: 1.5, "aria-hidden": true }), t('receipt.ask')] }));
}
