import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ChevronDown, Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { chooseLanguage, LANGUAGES } from '@/i18n';
import { ChoiceMenu } from './ChoiceMenu';
/** On a phone only the globe is shown. */
export function LanguageMenu({ className }) {
    const { t, i18n } = useTranslation();
    const now = LANGUAGES.find((l) => l.code === i18n.language) ?? LANGUAGES[0];
    return (_jsx(ChoiceMenu, { value: now.code, choices: LANGUAGES.map((l) => ({ value: l.code, name: l.name, lang: l.code })), onChoose: (code) => void chooseLanguage(code), children: _jsxs("button", { type: "button", className: className, "aria-label": `${t('bar.language')}: ${now.name}`, children: [_jsx(Globe, { className: "size-[18px] shrink-0", strokeWidth: 1.5, "aria-hidden": true }), _jsx("span", { className: "max-lg:hidden", children: now.name }), _jsx(ChevronDown, { className: "size-4 max-lg:hidden", strokeWidth: 1.5, "aria-hidden": true })] }) }));
}
