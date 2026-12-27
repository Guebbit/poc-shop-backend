/**
 * @module
 * Delivering a fiscal document to the e-invoice network and keeping its state: the first send, the
 * sweep that asks the network about what it has not decided, and staff's send-again. Only a fiscal
 * document is ever sent — a sale record, a credit record and a debit record carry no `transmission`.
 *
 * A rejection is written with its `invoicing.einvoice_rejected` event in one transaction.
 *
 * @see docs/modules/invoicing.md#the-e-invoicing-port
 */

import { withTransaction } from '@infrastructure/runtime/database';
import { enqueueOutboxEvent, nudgeOutbox } from '@kernel/outbox';
import { logger } from '@infrastructure/adapters/logger';
import { INVOICING_EINVOICE_REJECTED } from '../events';
import type {
    CreditNoteDocument,
    DebitNoteDocument,
    InvoiceDocument,
    Transmission
} from '../model';
import type { InvoiceDocumentKind } from '../pii';
import { resolveEInvoicingProvider, type TransmissionOutcome } from '../providers';
import { invoicingRepository } from '../repository';
import { einvoicingDocumentOf } from './render';

/** How many documents of each kind one sweep looks at. */
const SWEEP_LIMIT = 50;

/**
 * The state a network answer leaves a document in.
 * @param before - the state before this attempt
 * @param outcome - what the network answered
 */
const afterAttempt = (
    before: Transmission | undefined,
    outcome: TransmissionOutcome
): Transmission => ({
    status: outcome.status,
    ...(outcome.networkId === undefined ? {} : { networkId: outcome.networkId }),
    ...(outcome.rejectionKind === undefined ? {} : { rejectionKind: outcome.rejectionKind }),
    ...(outcome.rejectionReason === undefined ? {} : { rejectionReason: outcome.rejectionReason }),
    attempts: (before?.attempts ?? 0) + 1,
    lastAttemptAt: new Date()
});

/**
 * Write what the network answered, and tell staff when it rejected the document.
 *
 * @param collection - which collection holds the document
 * @param document - the stored document
 * @param outcome - what the network answered
 * @returns the new state
 */
const record = (
    collection: InvoiceDocumentKind,
    document: InvoiceDocument | CreditNoteDocument | DebitNoteDocument,
    outcome: TransmissionOutcome
): Promise<Transmission> => {
    const next = afterAttempt(document.transmission, outcome);
    return withTransaction((session) =>
        invoicingRepository.writeTransmission(collection, document._id, next, session).then(() =>
            outcome.status === 'rejected' && outcome.rejectionKind !== undefined
                ? enqueueOutboxEvent(
                      INVOICING_EINVOICE_REJECTED,
                      {
                          orderId: String(document.orderId),
                          documentId: String(document._id),
                          number: document.number,
                          rejection: outcome.rejectionKind,
                          ...(outcome.rejectionReason === undefined
                              ? {}
                              : { reason: outcome.rejectionReason })
                      },
                      String(document.orderId),
                      session
                  )
                : undefined
        )
    ).then(() => {
        // The event goes out now, not at the next sweep.
        if (outcome.status === 'rejected' && outcome.rejectionKind !== undefined) nudgeOutbox();
        return next;
    });
};

/**
 * Hand a document to the network and record the answer.
 *
 * @param collection - which collection holds the document
 * @param document - the stored fiscal document
 * @returns the document's new delivery state
 */
export const transmitDocument = (
    collection: InvoiceDocumentKind,
    document: InvoiceDocument | CreditNoteDocument | DebitNoteDocument
): Promise<Transmission> =>
    resolveEInvoicingProvider()
        .send(einvoicingDocumentOf(document, collection))
        .then((outcome) => record(collection, document, outcome));

/**
 * Ask the network where a document it holds stands.
 * @param collection - which collection holds the document
 * @param document - the stored document, with a `transmission.networkId`
 */
const refreshDocument = (
    collection: InvoiceDocumentKind,
    document: InvoiceDocument | CreditNoteDocument | DebitNoteDocument
): Promise<Transmission> =>
    document.transmission?.networkId === undefined
        ? transmitDocument(collection, document)
        : resolveEInvoicingProvider()
              .status(document.transmission.networkId)
              .then((outcome) => record(collection, document, outcome));

/**
 * The sweep: send what was never handed over, and ask the network about what it has not decided.
 * One failing document never stops the rest; its failure is logged, counted and tried again next
 * run. The job that runs this ends failed when any did, so the red streak alerts.
 *
 * @returns how many documents it looked at, and how many of those failed
 */
export const sweepTransmissions = (): Promise<{ checked: number; failed: number }> =>
    invoicingRepository
        .findPendingTransmissions(SWEEP_LIMIT)
        .then(({ invoices, creditNotes, debitNotes }) => {
            const work = [
                ...invoices.map((document) => ['invoice', document] as const),
                ...creditNotes.map((document) => ['credit-note', document] as const),
                ...debitNotes.map((document) => ['debit-note', document] as const)
            ];
            return Promise.all(
                work.map(([collection, document]) =>
                    refreshDocument(collection, document).then(
                        () => true,
                        (error: unknown) => {
                            logger.warn({
                                message:
                                    'An e-invoice could not be sent or checked; it stays pending.',
                                documentId: String(document._id),
                                error
                            });
                            return false;
                        }
                    )
                )
            ).then((answers) => ({
                checked: work.length,
                failed: answers.filter((worked) => !worked).length
            }));
        });
