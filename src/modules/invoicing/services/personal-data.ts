/**
 * @module
 * `POST /account/export`'s own section for this module — see `module.ts`'s `personalData`. No
 * `erase`: no collection stores `userId` at all, only `orderId`, so there is nothing here to
 * unlink once `orders`' own `detachUserId` has already broken that link on the order itself — the
 * same Art. 17(3)(b)/(e) retention exemption `orders/model.ts`'s own `userId` comment documents.
 */

import { orderService } from '@modules/orders';
import { invoicingRepository } from '../repository';
import { presentExportedDocument, type ExportedDocument } from '../presenter';

/**
 * Every invoice, credit note and debit note issued for one account's own orders — collected by first
 * reading `orders`' own export (the account's order ids), then this module's three collections by
 * `orderId`, since none is itself keyed by `userId`.
 * @param userId - the account requesting its export
 */
export const collectPersonalData = (
    userId: string
): Promise<{
    invoices: ExportedDocument[];
    creditNotes: ExportedDocument[];
    debitNotes: ExportedDocument[];
}> =>
    orderService.findOwnOrders(userId).then((orders) =>
        Promise.all(
            orders.map((order) =>
                Promise.all([
                    invoicingRepository.findInvoicesByOrderId(order.id),
                    invoicingRepository.findCreditNotesByOrderId(order.id),
                    invoicingRepository.findDebitNotesByOrderId(order.id)
                ])
            )
        ).then((rows) => ({
            // Every invoice, the ones a correction cancelled included: each was issued to this buyer.
            invoices: rows.flatMap(([invoices]) =>
                invoices.map((invoice) => presentExportedDocument(invoice))
            ),
            creditNotes: rows.flatMap((row) => row[1].map((note) => presentExportedDocument(note))),
            debitNotes: rows.flatMap((row) => row[2].map((note) => presentExportedDocument(note)))
        }))
    );
