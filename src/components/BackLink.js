import { jsx as _jsx } from "react/jsx-runtime";
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { requestName } from '@/lib/format';
import { href, returnPath, useRoute } from '@/lib/router';
import { linkStyle } from './ui';
/** Back to the purchase it was opened from or, without one, to the place given. */
export function BackLink({ path, name }) {
    const { t } = useTranslation();
    const from = returnPath(useRoute().query);
    const purchase = from?.match(/^admin\/cargas\/([^?]+)/)?.[1];
    return (_jsx("a", { href: href(from ?? path), className: cn(linkStyle, 'justify-self-start'), children: from ? (purchase ? t('rules.backTo', { id: requestName(decodeURIComponent(purchase)) }) : t('app.back')) : name }));
}
