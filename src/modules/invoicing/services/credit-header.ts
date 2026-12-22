/**
 * @module
 * The fields a credit-side document copies from the invoice it reverses: its zone, currency, locale,
 * order number, seller and the buyer block, decrypted under the invoice's id and re-encrypted under
 * the new document's own. A credit document reads like the invoice it reverses.
 */

import type { Types } from 'mongoose';
import { decryptInvoiceParty, encryptInvoiceParty } from '../pii';
import type { InvoiceDocument, InvoiceParty } from '../model';

/**
 * @param invoice - the invoice or sale record being reversed
 * @param id - the credit document's pre-allocated `_id`
 */
export const creditHeader = (invoice: InvoiceDocument, id: Types.ObjectId) => ({
    orderId: invoice.orderId,
    invoiceId: invoice._id,
    invoiceNumber: invoice.number,
    timezone: invoice.timezone,
    currency: invoice.currency,
    locale: invoice.locale,
    orderNumber: invoice.orderNumber,
    ...(invoice.billingAddress
        ? {
              billingAddress: encryptInvoiceParty(
                  decryptInvoiceParty(invoice.billingAddress, 'invoice', invoice._id),
                  'credit-note',
                  id
              )
          }
        : {}),
    seller: invoice.seller,
    ...(invoice.pdfTitle === undefined ? {} : { pdfTitle: invoice.pdfTitle }),
    ...(invoice.pdfNotice === undefined ? {} : { pdfNotice: invoice.pdfNotice })
});

/**
 * The invoice's buyer block in plaintext, or `undefined` when it has none (or it was erased).
 * @param invoice - the invoice or sale record
 */
export const buyerOfInvoice = (invoice: InvoiceDocument): InvoiceParty | undefined =>
    invoice.billingAddress
        ? decryptInvoiceParty(invoice.billingAddress, 'invoice', invoice._id)
        : undefined;
