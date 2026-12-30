import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Component, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AppProvider } from './app-state';
import { DemoControls, DemoDate, DemoStrip } from './components/DemoStrip';
import { Button } from './components/ui';
import { go, useRoute } from './lib/router';
import { CardPage } from './screens/admin/CardPage';
import { Closing } from './screens/admin/Closing';
import { Dashboard } from './screens/admin/Dashboard';
import { Detail } from './screens/admin/Detail';
import { Fleet } from './screens/admin/Fleet';
import { Purchases } from './screens/admin/Purchases';
import { Vehicle } from './screens/admin/Vehicle';
import { Reports } from './screens/admin/Reports';
import { Rules } from './screens/admin/Rules';
import { Station } from './screens/admin/Station';
import { Driver } from './screens/Driver';
import { Entry } from './screens/Entry';
export function App() {
    const { t } = useTranslation();
    return (_jsx(CrashGuard, { children: _jsx(AppProvider, { loading: _jsxs(_Fragment, { children: [_jsx(DemoStrip, {}), _jsx("p", { role: "status", className: "p-6", children: t('app.loading') })] }), failed: (retry) => (_jsxs(_Fragment, { children: [_jsx(DemoStrip, {}), _jsxs("div", { className: "grid justify-items-start gap-3 p-6", children: [_jsx("p", { children: t('app.loadError') }), _jsx(Button, { onClick: retry, children: t('app.retry') })] })] })), children: _jsx(Screens, {}) }) }));
}
const TABLES = {
    vehiculos: 'vehicles',
    conductores: 'drivers',
    tarjetas: 'cards',
    estaciones: 'stations',
    flota: 'vehicles',
};
function Screens() {
    const { parts, query } = useRoute();
    const [area, section, id] = parts;
    const path = parts.join('/');
    const first = useRef(true);
    // Each new screen starts at the top, with the title read aloud.
    useEffect(() => {
        if (first.current) {
            first.current = false;
            return;
        }
        if (!query.get('regla'))
            window.scrollTo(0, 0);
        document.querySelector('main h1')?.focus({ preventScroll: true });
    }, [path]);
    const role = area === 'admin' ? 'admin' : area === 'conductor' ? 'driver' : undefined;
    if (!role)
        return _jsx(Entry, {});
    const screen = () => {
        if (role === 'admin') {
            if (section === 'cargas')
                return id ? _jsx(Detail, { id: id }, id) : _jsx(Purchases, {});
            // 'cierre' and 'flota' are the addresses of the version before: links to them still work.
            if (section === 'contabilidad' || section === 'cierre')
                return _jsx(Closing, {});
            if (section === 'reportes')
                return _jsx(Reports, {});
            if (section === 'vehiculos' && id)
                return _jsx(Vehicle, { id: id, tab: query.get('ver') ?? '' }, id);
            if (section === 'tarjetas' && id)
                return _jsx(CardPage, { id: id }, id);
            if (section === 'estaciones' && id)
                return _jsx(Station, { id: id }, id);
            const table = section && TABLES[section];
            if (table)
                return _jsx(Fleet, { tab: table, fleetId: query.get('flota') ?? '', driverId: query.get('conductor') ?? '' }, table);
            if (section === 'reglas') {
                return _jsx(Rules, { fleetId: query.get('flota') ?? '', rule: query.get('regla') ?? '', from: query.get('carga') ?? '' });
            }
            return _jsx(Dashboard, {});
        }
        return (_jsx(Driver, { parts: parts.slice(1) }));
    };
    return (_jsxs(_Fragment, { children: [_jsxs(DemoStrip, { children: [_jsx(DemoDate, {}), _jsx(DemoControls, { role: role })] }), screen()] }));
}
/** If a screen fails, it says so and offers a way out instead of leaving the page blank. */
class CrashGuard extends Component {
    state = { crashed: false };
    static getDerivedStateFromError() {
        return { crashed: true };
    }
    render() {
        if (!this.state.crashed)
            return this.props.children;
        return (_jsx(Crash, { onExit: () => {
                go('');
                this.setState({ crashed: false });
            } }));
    }
}
function Crash({ onExit }) {
    const { t } = useTranslation();
    return (_jsxs(_Fragment, { children: [_jsx(DemoStrip, {}), _jsxs("main", { className: "grid justify-items-start gap-3 p-6", children: [_jsx("h1", { children: t('app.crashTitle') }), _jsx("p", { children: t('app.crashText') }), _jsx(Button, { onClick: onExit, children: t('app.changeRole') })] })] }));
}
