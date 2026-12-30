import { round2 } from '../data/operations';
/** The amount of the invoice several purchases show. Only one of them received it. */
const sharedInvoiceAmount = (p, byId) => [p, ...p.labels.sharedWith.map((id) => byId.get(id))].find((x) => x?.op.invoice)?.op.invoice?.amount ?? null;
/** If that amount is the one that was charged here. Null when there is nothing to compare. */
export function invoiceFits(p, byId) {
    const invoice = sharedInvoiceAmount(p, byId);
    return invoice == null ? null : Math.abs(invoice - p.amount) < 0.005;
}
export function settle(p, byId, all) {
    const { labels } = p;
    const answers = all.filter((r) => r.purchaseId === p.op.id);
    const find = (q) => answers.find((r) => r.question === q);
    // An answer only counts while the data still raises that question.
    const vehicle = labels.vehicle === 'doubt' ? find('vehicle') : undefined;
    const invoice = find('repeated-invoice');
    let difference = labels.difference;
    const papers = [];
    if (labels.papers === 'mismatch') {
        if (labels.papersReasons.includes('repeated-invoice')) {
            papers.push('repeated-invoice');
            const amount = sharedInvoiceAmount(p, byId);
            // Now that it's known to be this one, its amount can be compared.
            if (invoice?.choice === 'mine' && amount != null)
                difference = round2(p.amount - amount);
            if (invoice?.choice === 'mine' && difference !== 0)
                papers.push('amount');
        }
        if (labels.papersReasons.includes('amount'))
            papers.push('amount');
        if (labels.papersReasons.includes('shop'))
            papers.push('shop');
    }
    const asked = labels.papers === 'void'
        ? []
        : [...(labels.vehicle === 'doubt' ? ['vehicle'] : []), ...(labels.card ? ['card'] : []), ...papers];
    const NOT_PAPERS = ['vehicle', 'card'];
    const open = asked.filter((q) => !find(q));
    const state = () => {
        if (labels.papers === 'void')
            return 'void';
        // Its own invoice is still missing, so the rest of the papers can't be settled.
        if (invoice?.choice === 'other')
            return open.some((q) => NOT_PAPERS.includes(q)) ? 'review' : 'waiting';
        if (open.length)
            return 'review';
        return labels.papers === 'waiting' ? 'waiting' : 'ready';
    };
    return {
        state: state(),
        vehicleId: vehicle?.vehicleId ?? labels.vehicleId,
        open: invoice?.choice === 'other' ? open.filter((q) => NOT_PAPERS.includes(q)) : open,
        answers: answers.filter((r) => asked.includes(r.question)),
        difference,
    };
}
/**
 * One answer for all the purchases that show the same invoice: it's from one of them, or from none.
 * The others keep waiting for their own.
 */
export function withInvoiceOwner(all, group, ownerId, record) {
    return group.reduce((list, purchaseId) => withResolution(withoutResolution(list, purchaseId, 'repeated-invoice'), {
        question: 'repeated-invoice', choice: purchaseId === ownerId ? 'mine' : 'other', purchaseId, ...record,
    }), all);
}
/** Takes an answer back. If it was about the invoice, what depended on it goes too. */
export const withoutResolution = (all, purchaseId, question) => all.filter((r) => r.purchaseId !== purchaseId ||
    (r.question !== question && !(question === 'repeated-invoice' && r.question === 'amount')));
/** A new answer replaces the one that question had. */
export const withResolution = (all, next) => [
    ...withoutResolution(all, next.purchaseId, next.question),
    next,
];
