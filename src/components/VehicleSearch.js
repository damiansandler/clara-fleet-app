import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { number } from '@/lib/format';
import { matches } from '@/lib/search';
import { inForceOn } from '@/rules/assignments';
import { Field, Option, Plate } from './ui';
const SHOWN = 6;
/** Finds a vehicle by its plate, model or driver. Those of the same fleet go first. */
export function VehicleSearch(props) {
    const { t } = useTranslation();
    const { model } = useApp();
    const [text, setText] = useState('');
    const today = model.closing.slice(0, 10);
    const drivers = (id) => [
        ...new Set(model.data.assignments.filter((a) => a.vehicleId === id && inForceOn(a, today)).map((a) => a.driverName)),
    ];
    const found = model.data.vehicles
        .filter((v) => !props.except.includes(v.id))
        .map((v) => ({ v, names: drivers(v.id) }))
        .filter(({ v, names }) => matches(text, v.plate, v.model, ...names))
        .sort((a, b) => Number(b.v.id === props.value) - Number(a.v.id === props.value) ||
        Number(b.v.fleetId === props.fleetId) - Number(a.v.fleetId === props.fleetId) ||
        a.v.plate.localeCompare(b.v.plate));
    return (_jsxs("div", { className: "grid gap-2", children: [_jsx(Field, { id: props.id, type: "search", autoComplete: "off", label: t('resolve.vehicle.search'), help: t('resolve.vehicle.searchHelp'), error: props.error, value: text, onChange: (e) => setText(e.target.value), 
                // Enter looks for it. It doesn't send the answer.
                onKeyDown: (e) => e.key === 'Enter' && e.preventDefault() }), _jsx("div", { role: "radiogroup", "aria-label": t('resolve.vehicle.pick'), className: "grid gap-1.5", children: found.slice(0, SHOWN).map(({ v, names }) => (_jsxs(Option, { name: `${props.id}-vehicle`, value: v.id, checked: v.id === props.value, className: "py-2", onChange: () => props.onChange(v.id), children: [_jsx(Plate, { children: v.plate }), ' ', _jsx("span", { className: "text-[13px] text-subtle-foreground", children: [v.model, ...names, v.fleetId !== props.fleetId && model.data.fleets.find((f) => f.id === v.fleetId)?.name].filter(Boolean).join(' · ') })] }, v.id))) }), _jsx("p", { role: "status", className: "text-[13px] text-subtle-foreground", children: found.length === 0
                    ? t('resolve.vehicle.notFound')
                    : found.length > SHOWN && t('resolve.vehicle.more', { count: found.length - SHOWN, n: number(found.length - SHOWN) }) })] }));
}
