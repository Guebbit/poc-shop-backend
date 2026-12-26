/**
 * @module
 * The e-invoicing port — the seam a national e-invoicing network plugs into. Which implementation
 * answers is a deployment decision (`NODE_EINVOICING_PROVIDER`), not a code path — shaped after
 * `payments/providers`: one interface, one shipped implementation (`pdf`), and a live deployment
 * adds a file plus one line to the registry below.
 *
 * `pdf` is the only implementation this boilerplate ships: it renders the buyer's copy and sends
 * nothing. Italy's SdI and the EU's Peppol network are NOT built here; a national adapter renders,
 * sends and reports back through the same port (`send`, `status`), and says whether it delivers to
 * SdI (`sendsThroughSdi`), which decides whether a stamped document needs staff to settle its stamp.
 *
 * @see docs/modules/invoicing.md#the-e-invoicing-port
 */

import { requireProvider } from '@infrastructure/runtime/provider-registry';
import { defineProbe } from '@infrastructure/config/define';
import { invoicingConfig } from '../config';
import { pdfEInvoicingProvider } from './pdf';
import { einvoicingProviderRegistry } from './registry';
import type { CreditNoteReason, DebitNoteReason, FrozenTaxDocument, RejectionKind } from '../model';

/** Which kind of document is being issued — each prints under its own title and disclaimer. */
export type EInvoicingDocumentKind =
    'invoice' | 'creditNote' | 'saleRecord' | 'creditRecord' | 'debitNote' | 'debitRecord';

/**
 * Everything a provider needs to render one document — the same frozen fields `model.ts`'s
 * `FrozenTaxDocument` persists, plus the printed number and which kind of document this is. Never
 * the Mongoose document itself: a provider must not be able to reach the database.
 */
export type EInvoicingDocument = Omit<FrozenTaxDocument, 'orderId'> & {
    /** The document's own id, the network's idempotency key. */
    id: string;
    kind: EInvoicingDocumentKind;
    /** Present only on a credit note — the invoice it reverses, and why. */
    reversalOf?: { number: string; reason: CreditNoteReason; returnCode?: string };
    /**
     * Present only on a debit note (TD05) or debit record: the invoice and the credit note it
     * cancels. A national adapter must map `debitNote` to the network's debit-note document type.
     */
    debitOf?: {
        invoiceNumber: string;
        creditNoteNumber: string;
        reason: DebitNoteReason;
        returnCode?: string;
    };
};

/** What the network answered about a document, whether asked by `send` or by `status`. */
export interface TransmissionOutcome {
    /**
     * `accepted`: the network took it. `pending`: it has not decided. `rejected`: it refused, and
     * `rejectionKind` says why. `not_sent`: this provider sends nothing.
     */
    status: 'accepted' | 'pending' | 'rejected' | 'not_sent';
    /** The network's own id for the document, once it holds one. */
    networkId?: string;
    /** `never_issued`: a fixable data problem, staff send it again. `refused_by_buyer`: the buyer's side said no. */
    rejectionKind?: RejectionKind;
    rejectionReason?: string;
}

/** What an implementation must provide. */
export interface EInvoicingProvider {
    /** The name this provider identifies itself by — for logs, never persisted onto a document today. */
    name: string;

    /**
     * Whether this provider delivers to SdI. A stamped document to a buyer abroad issued under one
     * that does not needs staff to settle its stamp another way. Read as this flag, never by name.
     */
    sendsThroughSdi: boolean;

    /**
     * Turn a frozen document into the PDF the buyer downloads. Must be a pure render, safe to
     * repeat: it runs on every download that finds no stored copy. Never transmit from here.
     * @param document - every frozen field the document was issued with
     * @returns the PDF's bytes
     */
    render(document: EInvoicingDocument): Promise<Buffer>;

    /**
     * Hand a document to the network. Safe to repeat: the document's id is the idempotency key, so a
     * second send of the same document is the same delivery. A provider that sends nothing answers
     * `not_sent`.
     * @param document - every frozen field the document was issued with
     */
    send(document: EInvoicingDocument): Promise<TransmissionOutcome>;

    /**
     * Ask the network where a sent document stands.
     * @param networkId - what `send` answered
     */
    status(networkId: string): Promise<TransmissionOutcome>;
}

// `pdf` is always there; a real adapter or a double registers itself beside it (see `./registry`).
einvoicingProviderRegistry.register(pdfEInvoicingProvider.name, pdfEInvoicingProvider);

/**
 * The configured e-invoicing provider, read fresh per call rather than memoised — the same
 * reasoning `payments/providers#resolvePaymentProvider` gives for its own registry.
 * @returns the implementation `NODE_EINVOICING_PROVIDER` names (default `pdf`)
 * @throws {Error} when the variable names an implementation this build does not have
 */
export const resolveEInvoicingProvider = (): EInvoicingProvider => {
    return requireProvider(
        einvoicingProviderRegistry,
        'NODE_EINVOICING_PROVIDER',
        invoicingConfig().NODE_EINVOICING_PROVIDER
    );
};

/**
 * Boot probe for `NODE_EINVOICING_PROVIDER`: a typo would otherwise throw on the first invoice. A
 * shape-less slice, because the resolver imports the config and the config therefore cannot
 * import the resolver.
 */
export const invoicingProviderProbe = defineProbe('invoicing-provider', resolveEInvoicingProvider);
