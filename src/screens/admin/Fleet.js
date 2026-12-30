import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Ban, Check, Minus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { Badge, Field, LinkButton, linkStyle, Plate, Select } from '@/components/ui';
import { capital, day, dayHour, longDate, money, number, word } from '@/lib/format';
import { applyFilters, optionsOf } from '@/lib/filters';
import { go, href, replace, returnPath, useRoute } from '@/lib/router';
import { yardVehicles } from '@/metrics/spending';
import { inForceOn } from '@/rules/assignments';
import { isCardBlockedAt, isRetiredOn } from '@/rules/decide';
import { blockedBy, fuelsOf, stationPrice } from '@/rules/stations';
import { priceOn } from '@/rules/prices';
import { cardSpending } from '@/metrics/cards';
import { DriverPanel } from './DriverPanel';
import { openVehicle } from './Vehicle';
import { Layout } from './Layout';
import { rememberList } from './list-path';
/** The addresses are in Spanish, like the rest of the app. */
const PATHS = { vehicles: 'vehiculos', drivers: 'conductores', cards: 'tarjetas', stations: 'estaciones' };
const PRICE = { agreed: 'negociado', expired: 'vencido', none: 'sin-negociar' };
const FLAG = 'solo';
export function Fleet({ tab, fleetId, driverId }) {
    const { t } = useTranslation();
    const { model } = useApp();
    const { query } = useRoute();
    const wanted = query.get('buscar') ?? '';
    const [text, setText] = useState(wanted);
    // The menu opens the list again without filters, and the browser's back button may bring another search
    const [seen, setSeen] = useState(wanted);
    if (wanted !== seen) {
        setSeen(wanted);
        setText(wanted);
    }
    const { data } = model;
    const fleets = data.fleets.filter((f) => [...data.vehicles, ...data.cards].some((x) => x.fleetId === f.id));
    const fleet = fleets.some((f) => f.id === fleetId) ? fleetId : '';
    const { columns, rows, filters, flags } = useTables(fleet)[tab]();
    const base = `admin/${PATHS[tab]}`;
    const chosen = Object.fromEntries([...filters.map((f) => f.id), FLAG].map((id) => [id, query.get(id) ?? '']));
    const shown = applyFilters(rows, text, chosen);
    const active = !!text || Object.values(chosen).some(Boolean);
    const address = (change) => {
        const next = new URLSearchParams(Object.entries({ flota: fleet, buscar: text, ...chosen, ...change }).filter(([, v]) => v));
        return `${base}${next.size ? `?${next}` : ''}`;
    };
    const set = (change) => replace(address(change));
    // The way back from a page leads to the list as it was left.
    useEffect(() => rememberList(address({})));
    const from = returnPath(query);
    return (_jsxs(Layout, { section: tab, children: [_jsxs("div", { children: [_jsx("h1", { tabIndex: -1, children: t(`nav.${tab}`) }), _jsx("p", { className: "text-subtle-foreground", children: t(`fleet.${tab}Intro`, { date: longDate(model.closing) }) })] }), tab === 'stations' && (_jsxs("p", { className: "-mt-3 text-subtle-foreground", children: [t('fleet.stationsText'), ' ', _jsx("a", { href: href(`admin/reglas?${new URLSearchParams({ flota: fleet, regla: 'blocked-site' })}`), className: linkStyle, children: t('nav.rules') })] })), _jsxs("div", { role: "search", className: "grid gap-3", children: [_jsxs("div", { className: "flex flex-wrap items-end gap-3", children: [_jsx(Field, { id: "list-search", type: "search", autoComplete: "off", className: "min-w-0 flex-[1_1_260px] max-md:basis-full", label: t(`filters.search.${tab}`), value: text, onChange: (e) => {
                                    setText(e.target.value);
                                    set({ buscar: e.target.value });
                                } }), _jsxs(Select, { id: "fleet-fleet", label: t('period.fleet'), className: SELECT, value: fleet, onChange: (e) => set({ flota: e.target.value }), children: [_jsx("option", { value: "", children: t('period.allFleets') }), fleets.map((f) => (_jsx("option", { value: f.id, children: f.name }, f.id)))] }), filters.map((f) => {
                                const options = optionsOf(rows, f.id).map((o) => ({ ...o, name: f.name(o.value) }));
                                // With a single value there is nothing to choose.
                                if (options.length < 2 && !chosen[f.id])
                                    return null;
                                return (_jsxs(Select, { id: `filter-${f.id}`, label: t(f.label), className: SELECT, value: chosen[f.id], onChange: (e) => set({ [f.id]: e.target.value }), children: [_jsx("option", { value: "", children: t('filters.all') }), options
                                            .sort((a, b) => a.name.localeCompare(b.name))
                                            .map((o) => (_jsxs("option", { value: o.value, children: [o.name, " (", number(o.count), ")"] }, o.value)))] }, f.id));
                            })] }), _jsxs("div", { className: "flex flex-wrap items-center gap-x-4 gap-y-2", children: [flags.map((f) => {
                                const count = optionsOf(rows, FLAG).find((o) => o.value === f.id)?.count ?? 0;
                                const on = chosen[FLAG] === f.id;
                                return count > 0 || on ? (_jsxs("button", { type: "button", "aria-pressed": on, onClick: () => set({ [FLAG]: on ? '' : f.id }), className: "min-h-9 rounded-full border border-border-strong bg-white px-3.5 text-[13px] font-medium tabular-nums aria-pressed:border-foreground aria-pressed:bg-accent aria-pressed:font-semibold max-md:min-h-11", children: [t(f.label), " ", _jsx("b", { children: number(count) })] }, f.id)) : null;
                            }), _jsx("span", { role: "status", className: "text-[13px] text-subtle-foreground tabular-nums", children: t('filters.shown', { n: number(shown.length), total: number(rows.length) }) }), active && (_jsx(LinkButton, { onClick: () => {
                                    setText('');
                                    set({ buscar: '', ...Object.fromEntries(Object.keys(chosen).map((id) => [id, ''])) });
                                }, children: t('filters.clear') }))] })] }), shown.length === 0 ? (_jsx("p", { children: t(active ? 'filters.none' : 'fleet.none') })) : (_jsxs("table", { className: "w-full border-collapse max-md:block", children: [_jsx("thead", { className: "max-md:hidden", children: _jsx("tr", { className: "border-b text-left text-xs text-muted-foreground", children: columns.map((c) => (_jsx("th", { className: "p-3 font-semibold", children: t(c) }, c))) }) }), _jsx("tbody", { className: "max-md:grid max-md:gap-2", children: shown.map((r) => (_jsx("tr", { onClick: r.open, className: "cursor-pointer hover:bg-accent max-md:grid max-md:gap-1.5 max-md:rounded-xl max-md:border max-md:px-4 max-md:py-3.5 md:border-b", children: r.cells.map((cell, i) => (_jsxs("td", { className: "tabular-nums max-md:flex max-md:flex-wrap max-md:justify-between max-md:gap-x-4 md:px-3 md:py-2.5", children: [_jsx("span", { className: "text-[13px] text-subtle-foreground md:hidden", children: t(columns[i]) }), _jsx("div", { className: "max-md:text-right", children: cell })] }, columns[i]))) }, r.id))) })] })), tab === 'drivers' && data.assignments.some((a) => a.driverId === driverId) && (_jsx(DriverPanel, { id: driverId, onClose: () => go(from ?? address({})) }))] }));
}
const SELECT = 'min-w-0 flex-[0_1_190px] max-md:flex-[1_1_140px]';
const Sub = ({ children }) => _jsx("div", { className: "text-[13px] text-subtle-foreground", children: children });
/** What each tab shows, with the assignments and prices in force on the closing day. */
function useTables(fleet) {
    const { t } = useTranslation();
    const { model, work } = useApp();
    const { data, look, closing } = model;
    const today = closing.slice(0, 10);
    const inFleet = (x) => !fleet || x?.fleetId === fleet;
    const fleetName = (id = '') => data.fleets.find((f) => f.id === id)?.name ?? id;
    const current = data.assignments.filter((a) => inForceOn(a, today));
    const live = (id) => {
        const card = look.cards.get(id);
        return !!card && !isCardBlockedAt(card, closing);
    };
    const plates = (list) => [...new Set(list.map((a) => look.vehicles.get(a.vehicleId)?.plate ?? a.vehicleId))];
    const names = (list) => [...new Set(list.map((a) => a.driverName))];
    const lines = (list, empty) => list.length ? list.map((x) => _jsx("div", { children: x }, x)) : _jsx("span", { className: "text-subtle-foreground", children: t(empty) });
    const byCard = useMemo(() => cardSpending(model.purchases), [model]);
    const uses = useMemo(() => new Set(model.purchases.map((p) => p.op.cardId)), [model]);
    const sharing = new Set([...new Set(current.map((a) => a.cardId))].filter((id) => new Set(current.filter((a) => a.cardId === id).map((a) => a.driverId)).size > 1));
    const { query } = useRoute();
    // The filters stay under the panel of a driver.
    const driverPath = (id) => {
        const next = new URLSearchParams(query);
        next.set('conductor', id);
        return `admin/conductores?${next}`;
    };
    const link = (path, name) => (_jsx("a", { href: href(path), className: linkStyle, onClick: (e) => e.stopPropagation(), children: name }));
    const fuelFilter = { id: 'combustible', label: 'fleet.fuel', name: (v) => capital(word('fuel', v)) };
    const named = (id, label) => ({ id, label, name: (v) => t(`filters.${v}`) });
    return {
        vehicles: () => {
            const yard = yardVehicles(data);
            return {
                columns: ['fleet.vehicle', 'period.fleet', 'fleet.fuel', 'fleet.driver', 'fleet.card', 'fleet.state'],
                filters: [{ id: 'modelo', label: 'vehicle.model', name: (v) => v }, fuelFilter, named('estado', 'fleet.state')],
                flags: [{ id: 'sin-tarjeta', label: 'filters.sin-tarjeta' }],
                rows: data.vehicles.filter(inFleet).map((v) => {
                    const own = current.filter((a) => a.vehicleId === v.id);
                    const cards = [...new Set(own.map((a) => a.cardId).filter(live))];
                    const retired = isRetiredOn(v, today);
                    return {
                        id: v.id,
                        open: () => openVehicle(v.id),
                        search: [v.plate, v.model, ...names(own)],
                        tags: { modelo: v.model, combustible: v.fuel, estado: retired ? 'retirado' : 'en-uso', solo: cards.length ? [] : 'sin-tarjeta' },
                        cells: [
                            _jsxs(_Fragment, { children: [link(`admin/vehiculos/${encodeURIComponent(v.id)}`, v.plate), _jsx(Sub, { children: v.model })] }),
                            fleetName(v.fleetId),
                            _jsxs(_Fragment, { children: [capital(word('fuel', v.fuel)), v.tankLiters != null && _jsxs(Sub, { children: [t('fleet.tank'), ": ", t('units.liters', { n: number(v.tankLiters) })] })] }),
                            lines(names(own), 'fleet.nobody'),
                            cards.length ? lines(cards, '') : _jsx("span", { className: "text-subtle-foreground", children: t(yard.has(v.id) ? 'fleet.ownTank' : 'fleet.noCard') }),
                            retired ? (_jsx(Badge, { tone: "neutral", icon: Minus, children: v.retiredOn ? t('fleet.retiredSince', { date: day(v.retiredOn) }) : t('fleet.retired') })) : (_jsx(Badge, { tone: "success", icon: Check, children: t('fleet.active') })),
                        ],
                    };
                }),
            };
        },
        drivers: () => {
            const people = new Map(data.assignments.map((a) => [a.driverId, a.driverName]));
            return {
                columns: ['fleet.driver', 'fleet.vehicle', 'fleet.card', 'fleet.shift', 'period.fleet'],
                filters: [{ id: 'turno', label: 'fleet.shift', name: (v) => t(`fleet.${v}`, { defaultValue: v }) }],
                flags: [
                    { id: 'sin-vehiculo', label: 'filters.sin-vehiculo' },
                    { id: 'sin-tarjeta', label: 'filters.sin-tarjeta' },
                    { id: 'comparte', label: 'filters.comparte' },
                ],
                rows: [...people]
                    .map(([id, name]) => {
                    const own = current.filter((a) => a.driverId === id);
                    const last = own[0] ?? data.assignments.findLast((a) => a.driverId === id);
                    // A retired vehicle is still in the assignments, but it can't be driven.
                    const usable = own.filter((a) => {
                        const v = look.vehicles.get(a.vehicleId);
                        return v && !isRetiredOn(v, today);
                    });
                    return { id, name, own, usable, fleetId: look.cards.get(last.cardId)?.fleetId ?? '' };
                })
                    .filter(inFleet)
                    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
                    .map(({ id, name, own, usable, fleetId }) => ({
                    id,
                    open: () => go(driverPath(id)),
                    search: [name, ...plates(own), ...own.map((a) => a.cardId)],
                    tags: {
                        turno: own.map((a) => a.shift),
                        solo: [
                            !usable.length && 'sin-vehiculo',
                            !own.some((a) => live(a.cardId)) && 'sin-tarjeta',
                            own.some((a) => sharing.has(a.cardId)) && 'comparte',
                        ].filter((x) => x !== false),
                    },
                    cells: [
                        link(driverPath(id), name),
                        usable.length ? plates(usable).map((p) => _jsx(Plate, { children: p }, p)) : _jsx("span", { className: "text-subtle-foreground", children: t('fleet.noVehicle') }),
                        lines([...new Set(own.map((a) => a.cardId).filter(live))], 'fleet.noCard'),
                        lines([...new Set(own.map((a) => t(`fleet.${a.shift}`, { defaultValue: a.shift })))], 'fleet.nobody'),
                        fleetName(fleetId),
                    ],
                })),
            };
        },
        cards: () => ({
            columns: ['fleet.card', 'fleet.type', 'fleet.driver', 'fleet.vehicle', 'fleet.state', 'fleet.cardSpent', 'fleet.limit'],
            filters: [{ id: 'tipo', label: 'fleet.type', name: (v) => t(`fleet.form.${v}`, { defaultValue: v }) }, named('estado', 'fleet.state')],
            flags: [
                { id: 'compartida', label: 'filters.compartida' },
                { id: 'sin-uso', label: 'filters.sin-uso' },
            ],
            rows: data.cards.filter(inFleet).map((c) => {
                const own = current.filter((a) => a.cardId === c.id);
                const limit = work.limits[c.id] ?? c.limit;
                const noLimit = capital(t('limit.none'));
                return {
                    id: c.id,
                    open: () => go(`admin/tarjetas/${encodeURIComponent(c.id)}`),
                    search: [c.id, c.last4, ...names(own), ...plates(own)],
                    tags: {
                        tipo: c.form || [],
                        estado: live(c.id) ? 'activa' : 'bloqueada',
                        solo: [sharing.has(c.id) && 'compartida', !uses.has(c.id) && 'sin-uso'].filter((x) => x !== false),
                    },
                    cells: [
                        _jsxs(_Fragment, { children: [link(`admin/tarjetas/${encodeURIComponent(c.id)}`, c.id), c.last4 && _jsxs("span", { className: "text-[13px] text-subtle-foreground", children: [" \u2022\u2022\u2022\u2022 ", c.last4] }), _jsx(Sub, { children: fleetName(c.fleetId) })] }),
                        c.form ? t(`fleet.form.${c.form}`, { defaultValue: c.form }) : _jsx("span", { className: "text-subtle-foreground", children: t('fleet.unknown') }),
                        lines(names(own), 'fleet.nobody'),
                        own.length ? plates(own).map((p) => _jsx(Plate, { children: p }, p)) : _jsx("span", { className: "text-subtle-foreground", children: t('fleet.noVehicle') }),
                        live(c.id) ? (_jsx(Badge, { tone: "success", icon: Check, children: t('fleet.cardActive') })) : (_jsx(Badge, { tone: "destructive", icon: Ban, children: c.blockedAt ? t('fleet.cardBlockedSince', { date: dayHour(c.blockedAt) }) : t('fleet.cardBlocked') })),
                        _jsx("b", { className: "font-semibold whitespace-nowrap", children: money(byCard.get(c.id) ?? 0) }),
                        _jsxs("span", { className: "whitespace-nowrap", children: [limit == null ? noLimit : money(limit), c.id in work.limits && _jsx(Sub, { children: t('fleet.limitBefore', { amount: c.limit == null ? noLimit : money(c.limit) }) })] }),
                    ],
                };
            }),
        }),
        stations: () => {
            const blocking = (siteId) => blockedBy(model, siteId, today).filter((f) => inFleet({ fleetId: f.id }));
            // With a fleet chosen, the stations of the cities where it buys.
            const cities = new Set(model.purchases.filter((p) => p.op.fleetId === fleet).map((p) => look.sites.get(p.op.siteId)?.city));
            return {
                columns: ['fleet.station', 'fleet.price', 'fleet.state'],
                filters: [fuelFilter, named('precio', 'filters.price'), named('estado', 'fleet.state')],
                flags: [],
                rows: data.sites
                    .filter((s) => s.type !== 'tank' && (!fleet || cities.has(s.city) || blocking(s.id).length > 0))
                    .map((s) => {
                    const blocked = blocking(s.id);
                    return {
                        id: s.id,
                        open: () => go(`admin/estaciones/${encodeURIComponent(s.id)}`),
                        search: [s.name, s.city],
                        tags: { combustible: fuelsOf(s), precio: PRICE[stationPrice(s, today)], estado: blocked.length ? 'bloqueada' : 'permitida' },
                        cells: [
                            _jsxs(_Fragment, { children: [link(`admin/estaciones/${encodeURIComponent(s.id)}`, s.name), _jsx(Sub, { children: s.city })] }),
                            _jsx("div", { className: "grid gap-1.5", children: fuelsOf(s).map((fuel) => {
                                    const p = priceOn(s, fuel, today);
                                    return (_jsxs("div", { children: [capital(word('fuel', fuel)), ":", ' ', p?.agreed != null ? (_jsxs(_Fragment, { children: [_jsx("b", { className: "font-semibold", children: t('fleet.agreed', { price: money(p.agreed) }) }), p.agreedUntil && ` ${t('fleet.until', { date: longDate(p.agreedUntil) })}`] })) : (p?.list != null && t('fleet.listPrice', { price: money(p.list) })), _jsx(Sub, { children: p?.agreed != null
                                                    ? p.list != null && t('fleet.listPrice', { price: money(p.list) })
                                                    : p?.expiredOn
                                                        ? t('fleet.expired', { date: longDate(p.expiredOn) })
                                                        : t('fleet.notAgreed') })] }, fuel));
                                }) }),
                            blocked.length ? (_jsx(Badge, { tone: "destructive", icon: Ban, children: t('fleet.blockedIn', { fleets: blocked.map((f) => f.name).join(', ') }) })) : (_jsx(Badge, { tone: "success", icon: Check, children: t('fleet.allowed') })),
                        ],
                    };
                }),
            };
        },
    };
}
