import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { cva } from 'class-variance-authority';
import { Info, X } from 'lucide-react';
import { Dialog as RadixDialog, Popover } from 'radix-ui';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
const button = cva('inline-flex items-center justify-center gap-2 border border-transparent font-semibold transition-colors disabled:opacity-50', {
    variants: {
        variant: {
            primary: 'rounded-md bg-primary text-primary-foreground enabled:hover:bg-primary-hover',
            secondary: 'rounded-md border-link bg-secondary text-secondary-foreground enabled:hover:bg-accent',
        },
        size: {
            default: 'min-h-10 px-4 py-2',
            small: 'min-h-9 px-3.5 py-1 text-[13px] max-md:min-h-11',
            phone: 'min-h-12 w-full px-4 py-2 text-base',
        },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
});
export const Button = ({ variant, size, className, ...props }) => (_jsx("button", { type: "button", className: cn(button({ variant, size }), className), ...props }));
export const linkStyle = 'text-left font-semibold text-link underline underline-offset-3 py-1';
export const LinkButton = ({ className, ...props }) => (_jsx("button", { type: "button", className: cn(linkStyle, className), ...props }));
export const Card = ({ className, ...props }) => (_jsx("section", { className: cn('rounded-xl border bg-card p-5', className), ...props }));
const TONES = {
    success: 'text-success bg-success-bg',
    warning: 'text-warning bg-warning-bg',
    destructive: 'text-destructive bg-destructive-bg',
    info: 'text-info bg-info-bg',
    neutral: 'text-neutral bg-neutral-bg',
};
/** A state always carries text: color alone isn't enough. */
export const Badge = ({ tone, icon: Icon, children }) => (_jsxs("span", { className: cn('inline-flex items-center gap-1 rounded-full py-0.5 pr-2.5 pl-2 text-xs font-semibold whitespace-nowrap', TONES[tone]), children: [_jsx(Icon, { className: "size-3.5 shrink-0", strokeWidth: 2, "aria-hidden": true }), children] }));
export const Alert = ({ tone, title, children }) => (_jsxs("div", { className: cn('grid gap-1.5 rounded-lg border-l-3 border-l-current px-4 py-3.5', TONES[tone]), children: [title && _jsx("b", { className: "font-semibold", children: title }), children] }));
export const Plate = ({ children }) => (_jsx("span", { className: "inline-block rounded-sm bg-muted px-2 py-0.5 text-xs font-semibold tracking-wide", children: children }));
export const Simulated = ({ children }) => (_jsx("p", { className: "rounded-md border border-dashed border-input px-3 py-2 text-[13px] text-muted-foreground", children: children }));
/** A short explanation that opens with the mouse, by touch or with the keyboard. */
export function InfoTip({ what, children }) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const hovering = useRef(false);
    return (_jsxs(Popover.Root, { open: open, onOpenChange: setOpen, children: [_jsx(Popover.Trigger, { "aria-label": t('app.about', { what }), className: "-my-2 inline-grid size-8 place-items-center rounded-full text-link hover:bg-accent max-md:-my-3 max-md:size-11", onPointerEnter: (e) => {
                    if (e.pointerType !== 'mouse')
                        return;
                    hovering.current = true;
                    setOpen(true);
                }, onPointerLeave: (e) => {
                    if (e.pointerType !== 'mouse')
                        return;
                    hovering.current = false;
                    setOpen(false);
                }, 
                // With the mouse it's already open: the click shouldn't close it.
                onClick: (e) => hovering.current && e.preventDefault(), children: _jsx(Info, { className: "size-4", strokeWidth: 1.5, "aria-hidden": true }) }), _jsx(Popover.Portal, { children: _jsx(Popover.Content, { side: "top", sideOffset: 4, collisionPadding: 12, onOpenAutoFocus: (e) => e.preventDefault(), className: "z-50 grid max-w-72 gap-1.5 rounded-md bg-foreground px-3 py-2.5 text-[13px] leading-snug text-white", children: children }) })] }));
}
export function Dialog(props) {
    const { t } = useTranslation();
    return (_jsx(RadixDialog.Root, { open: props.open, onOpenChange: (open) => !open && props.onClose(), children: _jsxs(RadixDialog.Portal, { children: [_jsx(RadixDialog.Overlay, { className: "fixed inset-0 z-40 bg-sidebar/50" }), _jsxs(RadixDialog.Content, { "aria-describedby": undefined, className: "fixed top-1/2 left-1/2 z-40 grid max-h-[calc(100dvh-32px)] w-[min(500px,calc(100vw-32px))] -translate-1/2 gap-4 overflow-y-auto rounded-2xl bg-popover p-6 shadow-overlay", children: [_jsx(RadixDialog.Title, { children: props.title }), props.closable && (_jsx(RadixDialog.Close, { "aria-label": t('app.close'), className: "absolute top-3.5 right-3.5 grid size-11 place-items-center rounded-full hover:bg-accent", children: _jsx(X, { className: "size-[18px]", strokeWidth: 1.5, "aria-hidden": true }) })), props.children] })] }) }));
}
export const Actions = ({ children }) => (_jsx("div", { className: "flex flex-wrap justify-end gap-2", children: children }));
const control = 'w-full border border-input bg-card text-foreground hover:border-[#71757a] aria-invalid:border-destructive';
/** Label, control, help and error together, so a screen reader reads them as one. */
export function Field({ id, label, help, error, phone, className, ...input }) {
    const note = error || help;
    return (_jsxs("div", { className: cn('grid gap-1.5', className), children: [_jsx("label", { htmlFor: id, className: "text-[13px] font-semibold", children: label }), _jsx("input", { id: id, "aria-invalid": !!error || undefined, "aria-describedby": note ? `${id}-note` : undefined, className: cn(control, phone ? 'h-12 rounded-md px-3.5 text-base' : 'h-10 rounded-md px-3 max-md:h-11 max-md:text-base'), ...input }), note && (_jsx("small", { id: `${id}-note`, className: cn('text-[13px]', error ? 'text-destructive' : 'text-subtle-foreground'), children: note }))] }));
}
export const Select = ({ id, label, hideLabel, className, ...props }) => (_jsxs("div", { className: cn('grid gap-1', className), children: [_jsx("label", { htmlFor: id, className: hideLabel ? 'sr-only' : 'text-[13px] font-medium text-muted-foreground', children: label }), _jsx("select", { id: id, className: cn(control, 'h-10 rounded-md px-2.5 max-md:h-11 max-md:text-base'), ...props })] }));
/** A choice shown as a card, not as a loose circle. */
export const Option = ({ children, className, ...input }) => (_jsxs("label", { className: cn('flex cursor-pointer items-start gap-3 rounded-lg border border-border-strong bg-card p-3 hover:border-input has-checked:border-foreground has-checked:bg-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring', className), children: [_jsx("input", { type: "radio", className: "mt-px size-[18px] shrink-0 accent-link outline-none", ...input }), _jsx("span", { className: "min-w-0 flex-1", children: children })] }));
