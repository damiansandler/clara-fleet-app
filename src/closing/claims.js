import { daysWaiting } from './pending';
/** The differences the Admin decided to claim from the station, from the oldest one. The app doesn't contact anybody. */
export function claims(model, refunds) {
    return model.purchases
        .filter((p) => p.settled.difference > 0 && p.settled.answers.some((r) => r.question === 'amount' && r.choice === 'claim'))
        .sort((a, b) => Date.parse(a.op.at) - Date.parse(b.op.at))
        .map((purchase) => ({
        purchase,
        amount: purchase.settled.difference,
        days: daysWaiting(purchase.op.at, model.closing),
        returned: refunds.includes(purchase.op.id),
    }));
}
