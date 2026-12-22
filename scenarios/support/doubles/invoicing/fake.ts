/**
 * @module
 * The fake e-invoicing network — a test double, never shipped: it lives outside `src/` and is
 * registered only by the development doubles and the jest setup (`./register`). It renders nothing
 * itself (the PDF provider does) and delivers nothing: it answers what a test told it to, per
 * document, the way SdI would — accepted, pending, or rejected with a kind.
 */

import { pdfEInvoicingProvider } from '@modules/invoicing/providers/pdf';
import type { EInvoicingProvider, TransmissionOutcome } from '@modules/invoicing/providers';

/** What the network answers for a document, by its id; absent means accepted at once. */
const outcomes = new Map<string, TransmissionOutcome>();

/** What the network last answered for each network id, so `status` can repeat it. */
const known = new Map<string, TransmissionOutcome>();

/**
 * Test lever: what the network will answer for this document from now on.
 *
 * @param documentId - the document's `_id`
 * @param outcome - what `send` (and then `status`) answers
 */
export const setFakeEInvoiceOutcome = (documentId: string, outcome: TransmissionOutcome): void => {
    outcomes.set(documentId, outcome);
    // A status question about a network id the network already knows gets the new answer too.
    if (outcome.networkId !== undefined) known.set(outcome.networkId, outcome);
};

/** Test lever: forget every answer, so the next send is accepted again. */
export const resetFakeEInvoice = (): void => {
    outcomes.clear();
    known.clear();
};

/**
 * The fake network: the PDF provider's render, and a send that answers per `setFakeEInvoiceOutcome`.
 * Delivers to SdI, as a real Italian adapter would.
 */
export const fakeEInvoicingProvider: EInvoicingProvider = {
    name: 'fake',
    sendsThroughSdi: true,
    render: (document) => pdfEInvoicingProvider.render(document),
    send: (document) => {
        const outcome = outcomes.get(document.id) ?? {
            status: 'accepted' as const,
            networkId: `fake_einv_${document.id}`
        };
        const networkId = outcome.networkId ?? `fake_einv_${document.id}`;
        known.set(networkId, outcome);
        return Promise.resolve({ ...outcome, networkId });
    },
    status: (networkId) =>
        Promise.resolve(known.get(networkId) ?? { status: 'accepted', networkId })
};
