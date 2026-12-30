import Papa from 'papaparse';
import { dayOf, netCharge } from '../data/operations';
import { inPeriod } from '../metrics/spending';
import { canPay, stageOf } from '../rules/exception';
import { unpaid } from '../rules/payment';
import { notesOf } from './pending';
export const COLUMNS = [
    'day', 'hour', 'id', 'plate', 'vehicle', 'driver', 'card', 'station', 'city', 'fuel', 'liters', 'odometer', 'amount',
    'charged', 'decision', 'papers', 'fleet', 'costCenter', 'invoice',
];
export const NUMBERS = ['liters', 'odometer', 'amount', 'charged'];
/** One per purchase, also the ones with problems and the requests that were rejected. The newest goes first. */
export function transactions(model, requests, period, fleetId = '') {
    const { vehicles, sites, cards } = model.look;
    const fleets = new Map(model.data.fleets.map((f) => [f.id, f]));
    const drivers = new Map(model.data.assignments.map((a) => [a.driverId, a.driverName]));
    const names = (x) => ({
        plate: (x.vehicleId && vehicles.get(x.vehicleId)?.plate) || '',
        vehicle: (x.vehicleId && vehicles.get(x.vehicleId)?.model) || '',
        driver: x.driverId ? (drivers.get(x.driverId) ?? x.driverId) : '',
        station: sites.get(x.siteId)?.name ?? x.siteId,
        city: sites.get(x.siteId)?.city ?? '',
        fleet: fleets.get(x.fleetId)?.name ?? x.fleetId,
        costCenter: fleets.get(x.fleetId)?.costCenter ?? '',
        fleetId: x.fleetId,
    });
    const asked = unpaid(requests).map((r) => ({
        ...names({ ...r, fleetId: cards.get(r.cardId)?.fleetId ?? '' }),
        at: r.at, id: r.id, paid: canPay(r), card: r.cardId, fuel: r.fuel, liters: r.liters, odometer: r.odometer,
        amount: r.amount, charged: null, decision: stageOf(r), papers: canPay(r) ? ['no-charge'] : 'none', invoice: '',
    }));
    const bought = model.purchases.map((p) => {
        const { op } = p;
        const rejected = op.authorization?.approved === false;
        const notes = notesOf(p);
        return {
            ...names({ vehicleId: p.settled.vehicleId, siteId: op.siteId, fleetId: op.fleetId, driverId: op.request?.driverId }),
            at: op.at, id: op.id, paid: !rejected, card: op.cardId, fuel: op.request?.fuel ?? '',
            liters: op.receipt?.liters ?? op.request?.liters ?? null, odometer: op.request?.odometer ?? null,
            amount: p.amount, charged: netCharge(op),
            decision: rejected ? 'rejected' : p.state === 'void' ? 'void' : (p.stage ?? 'approved'),
            papers: rejected || p.state === 'void' ? 'none' : notes.length ? notes : p.settled.answers.length ? 'solved' : 'match',
            invoice: op.invoice?.fiscalKey || op.receipt?.fiscalKey || '',
        };
    });
    return [...asked, ...bought]
        .filter((x) => (!fleetId || x.fleetId === fleetId) && inPeriod(x.at, period))
        .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}
export const cellsOf = (x, words) => ({
    day: dayOf(x.at), hour: x.at.slice(11, 16), id: words.id(x.id), plate: x.plate, vehicle: x.vehicle, driver: x.driver,
    card: x.card, station: x.station, city: x.city, fuel: x.fuel && words.fuel(x.fuel), liters: x.liters, odometer: x.odometer,
    amount: x.amount, charged: x.charged, decision: words.decision(x.decision), papers: words.papers(x.papers), fleet: x.fleet,
    costCenter: x.costCenter, invoice: x.invoice,
});
export function transactionsCsv(list, words) {
    // Text that a spreadsheet would run as a formula is neutralized. Numbers are not text of the files.
    const safe = (v) => (typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : (v ?? ''));
    const rows = list.map((x) => {
        const cells = cellsOf(x, words);
        return COLUMNS.map((c) => safe(cells[c]));
    });
    return Papa.unparse([COLUMNS.map(words.column), ...rows], { newline: '\r\n' });
}
