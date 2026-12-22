/**
 * @module
 * Whether a paid order gets a numbered invoice or only a sale record. Every paid order keeps a
 * frozen record built like an invoice; it is a numbered invoice, sent to the network, when the shop's
 * policy says always, when the buyer has a VAT number, or when the buyer asked (a consumer who asks
 * gets one even where the policy says never). Otherwise it is a non-fiscal sale record.
 */

/** What a paid order's record is: a numbered invoice, or a non-fiscal sale record. */
export type DocumentKindName = 'invoice' | 'sale_record';

/** The shop's consumer policy, as the settings carry it. */
export type ConsumerInvoicePolicy = 'always' | 'on_request' | 'never';

/**
 * @param policy - the settings' consumer policy; `never` when the shop has no settings entry
 * @param invoiceRequested - the buyer ticked "I want an invoice" at checkout
 * @param buyerHasVatNumber - the billing address carries a VAT number
 */
export const documentKindFor = (
    policy: ConsumerInvoicePolicy,
    invoiceRequested: boolean,
    buyerHasVatNumber: boolean
): DocumentKindName =>
    policy === 'always' || buyerHasVatNumber || invoiceRequested ? 'invoice' : 'sale_record';
