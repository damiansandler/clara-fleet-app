import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Check } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
/** A button that opens a short list to choose one. `children` is the button. */
export function ChoiceMenu(props) {
    return (_jsxs(DropdownMenu.Root, { modal: false, children: [_jsx(DropdownMenu.Trigger, { asChild: true, children: props.children }), _jsx(DropdownMenu.Portal, { children: _jsx(DropdownMenu.Content, { align: "end", sideOffset: 4, collisionPadding: 12, className: "z-50 min-w-60 rounded-lg border border-border-strong bg-popover p-1.5 text-popover-foreground shadow-menu", children: _jsx(DropdownMenu.RadioGroup, { value: props.value, onValueChange: props.onChoose, children: props.choices.map((c) => (_jsxs(DropdownMenu.RadioItem, { value: c.value, className: "flex min-h-11 cursor-pointer items-center gap-3 rounded-sm px-2.5 py-1 outline-none data-highlighted:bg-accent", children: [_jsxs("span", { className: "min-w-0 flex-1", lang: c.lang, children: [_jsx("span", { className: c.about && 'block font-semibold', children: c.name }), c.about && _jsx("span", { className: "block text-[13px] text-subtle-foreground", children: c.about })] }), _jsx(DropdownMenu.ItemIndicator, { children: _jsx(Check, { className: "size-4", "aria-hidden": true }) })] }, c.value))) }) }) })] }));
}
