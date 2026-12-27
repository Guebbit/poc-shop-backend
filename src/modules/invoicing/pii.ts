/**
 * @module
 * Encrypts the buyer's address frozen on an invoice, a credit note or a debit note — twin of the orders
 * module's codec,
 * same `NODE_PII_ENCRYPTION_KEY` ring. The document stays whole as the legal copy; only its
 * storage is protected (GDPR Art. 32).
 *
 * Writes: `issue-invoice.ts`, `issue-credit-note.ts` and `reverse-credit-note.ts`, under the new document's pre-allocated `_id`.
 * Reads:  `render.ts` alone, the one place the plaintext is needed.
 */

import type { Types } from 'mongoose';
import { encryptPii, decryptPii } from '@infrastructure/security/pii-encryption';
import type { PostalAddressField } from '@domain-primitives/postal-address';
import type { InvoiceParty } from './model';

/** Which collection a document lives in; part of the AAD, so an invoice's address cannot pose as a credit or debit note's. */
export type InvoiceDocumentKind = 'invoice' | 'credit-note' | 'debit-note';

/**
 * The party's fields, walked by both directions. Its own five postal ones plus the VAT number and
 * the tax code, not the shared postal-address list: an invoice carries no phone, on purpose (data
 * minimisation, GDPR Art. 5(1)(c)). The network address's value is encrypted too, under the
 * {@link NETWORK_ADDRESS} field name; its kind is a plain label.
 */
export const PARTY_FIELDS = [
    'fullName',
    'street',
    'city',
    'zip',
    'country',
    'vatNumber',
    'taxCode'
] as const satisfies readonly (PostalAddressField | 'vatNumber' | 'taxCode')[];

/** The field name binding the network address's value, which sits one level down. */
export const NETWORK_ADDRESS = 'networkAddress';

/** The associated data binding one field of one document's address. */
export const partyAad = (
    kind: InvoiceDocumentKind,
    field: (typeof PARTY_FIELDS)[number] | typeof NETWORK_ADDRESS,
    documentId: string
): string => `invoicing:${kind}.billingAddress.${field}:${documentId}`;

/**
 * Rewrites every field of one party with `convert`. The VAT number, tax code and network address are optional: absent stays
 * absent, never the string `"undefined"`.
 *
 * @param convert - receives the stored value and its field name
 */
const mapParty = (
    party: InvoiceParty,
    convert: (
        value: string,
        field: (typeof PARTY_FIELDS)[number] | typeof NETWORK_ADDRESS
    ) => string
): InvoiceParty => ({
    fullName: convert(party.fullName, 'fullName'),
    street: convert(party.street, 'street'),
    city: convert(party.city, 'city'),
    zip: convert(party.zip, 'zip'),
    country: convert(party.country, 'country'),
    ...(party.vatNumber === undefined ? {} : { vatNumber: convert(party.vatNumber, 'vatNumber') }),
    ...(party.taxCode === undefined ? {} : { taxCode: convert(party.taxCode, 'taxCode') }),
    ...(party.networkAddress === undefined
        ? {}
        : {
              networkAddress: {
                  kind: party.networkAddress.kind,
                  value: convert(party.networkAddress.value, NETWORK_ADDRESS)
              }
          })
});

/**
 * A party encrypted for storage on one document.
 *
 * @param documentId - the document's own `_id`, pre-allocated before the insert
 */
export const encryptInvoiceParty = (
    party: InvoiceParty,
    kind: InvoiceDocumentKind,
    documentId: Types.ObjectId
): InvoiceParty =>
    mapParty(party, (value, field) => encryptPii(value, partyAad(kind, field, String(documentId))));

/**
 * A stored party decrypted.
 *
 * @param documentId - the `_id` of the document that holds it
 */
export const decryptInvoiceParty = (
    party: InvoiceParty,
    kind: InvoiceDocumentKind,
    documentId: Types.ObjectId
): InvoiceParty =>
    mapParty(party, (value, field) =>
        decryptPii(value, partyAad(kind, field, String(documentId)), `${kind} ${field}`)
    );
