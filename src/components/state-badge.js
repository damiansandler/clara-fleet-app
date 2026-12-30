import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Ban, Check, Clock, Eye, FileCheck, Minus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { stageOf } from '@/rules/exception';
import { Badge } from './ui';
const LOOK = {
    review: { tone: 'warning', icon: Eye },
    waiting: { tone: 'neutral', icon: Clock },
    ready: { tone: 'success', icon: Check },
    exported: { tone: 'info', icon: FileCheck },
    void: { tone: 'neutral', icon: Minus },
    approved: { tone: 'success', icon: Check },
    rejected: { tone: 'destructive', icon: Ban },
    asked: { tone: 'warning', icon: Clock },
    granted: { tone: 'success', icon: Check },
    denied: { tone: 'destructive', icon: Ban },
};
/** The state of a purchase, or the one of a new request. */
export function StateBadge({ state, forDriver }) {
    const { t } = useTranslation();
    return _jsx(Badge, { ...LOOK[state], children: t(forDriver && state === 'asked' ? 'driver.asked' : `state.${state}`) });
}
/** What the rules answered to a new request and, if there was one, what the Admin did after. */
export function RequestBadges({ request }) {
    const stage = stageOf(request);
    if (stage === 'approved' || stage === 'rejected')
        return _jsx(StateBadge, { state: stage });
    return (_jsxs("span", { className: "inline-flex flex-wrap gap-1.5", children: [_jsx(StateBadge, { state: "rejected" }), _jsx(StateBadge, { state: stage })] }));
}
