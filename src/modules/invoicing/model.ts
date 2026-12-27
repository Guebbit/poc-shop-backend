/**
 * @module
 * The invoice, credit-note and debit-note Mongoose schemas, plus their own yearly numbering counters — the
 * same `{ _id: year, seq }` convention `orders/model.ts`'s `OrderNumberCounterDocument` already
 * uses, one counter per series so a credit note's numbering can never borrow a number from the
 * invoice's own sequence (a debit note takes the invoice series). The series are gap-free: see `services/numbering.ts`.
 *
 * Every document is FROZEN at issue: every field below is copied from the order (or the invoice, for
 * a credit note; the credit note, for a debit note) at the moment it is written, never re-read or
 * re-joined afterwards. None is ever exposed as JSON — the only door onto any is a rendered PDF — so
 * there is no serialization transform here, unlike every other model in this codebase.
 */

import { model, Schema, Types } from 'mongoose';
import type { Document, Model } from 'mongoose';
import { moneyPath } from '@infrastructure/persistence/money-field';
import { decimalPlugin } from '@infrastructure/persistence/decimal-field';
import { applySerialization } from '@infrastructure/persistence/serialize';
import {
    OrderVatCategory,
    type BuyerIdKind,
    type InvoicingPolicy,
    type InvoicingSetting,
    type Operator,
    type OrderTaxSummaryRow
} from '@types';

/**
 * One frozen line — a product's title, quantity and the price/rate it was actually sold at. No
 * per-line net/tax/gross split stored here: the render pipeline re-derives it from these same four
 * fields via `orderTaxBreakdown`, the pure function this module reuses rather than re-implements —
 * storing the derived figures too would only be a second place for them to drift from what that
 * function computes. Order-level and shipping-apportioned figures ARE frozen below, since THOSE
 * depend on `requiresShipping` — a fact this line does not carry — and cannot be safely re-derived
 * from the line alone.
 */
export interface InvoiceLine {
    /**
     * The product the order line was for — how a credit note for returned goods finds the rate
     * each one was sold at. On a credit note, present on its goods lines, absent on a line that only
     * carries money.
     */
    productId?: Types.ObjectId;
    title: string;
    quantity: number;
    /** Gross (VAT-inclusive) unit price, exactly as `OrderLineProduct.price` freezes it. */
    unitPrice: string;
    /** The decimal VAT rate this line was actually charged — `0.22` for 22%. */
    taxRate: number;
    /**
     * The VAT category (EN 16931 `S`, `Z`, `E`) this line was charged under, copied from the order
     * line's own freeze; absent means `S`. `emails.ts#taxCategoryCode` prints it.
     */
    vatCategory?: OrderVatCategory;
    /** The exemption reason's key and what it said when the order froze it (BR-E-10), copied from the order line. */
    vatExemptionReason?: string;
    vatexCode?: string;
    exemptionText?: string;
    naturaCode?: string;
    legalReference?: string;
    /**
     * Whether the product ships, copied from the order line: the cross-border digital count reads
     * it. Absent on lines that only carry money.
     */
    requiresShipping?: boolean;
    /**
     * On a credit note's goods line: the units of the product it took back, so the next note and a
     * reissue know how many are left. Absent elsewhere.
     */
    returnedUnits?: number;
}

/** A billing or seller postal address, frozen onto the document at issue — Art. 226(e)/(f). */
export interface InvoiceParty {
    fullName: string;
    street: string;
    city: string;
    zip: string;
    country: string;
    /** The buyer's VAT number (Art. 226(4)), when the order carried one. Absent for a private buyer. */
    vatNumber?: string;
    /** The buyer's tax code (Italian `codice fiscale`), when the order carried one. */
    taxCode?: string;
    /** Where the e-invoice network delivers the invoice to the buyer, when the order carried one. */
    networkAddress?: { kind: 'sdi_code' | 'pec' | 'peppol_id'; value: string };
}

/**
 * The seller's own legal identity, frozen onto the document at issue — Art. 226(d)/(f)/(g). The
 * shop's identity less the fields an invoice does not carry; only the VAT number may be absent.
 */
export type InvoiceSeller = Pick<
    Operator,
    'legalName' | 'vatNumber' | 'street' | 'city' | 'zip' | 'country'
>;

/**
 * Fields an invoice and a credit note both freeze — everything Art. 226 and EN 16931's BR-CO-17
 * VAT-category reconciliation need, copied once and never revisited.
 */
export interface FrozenTaxDocument {
    /** The order this document was issued for. Never populated — a document outlives the order's own account link, same as the order itself. */
    orderId: Types.ObjectId;
    /** `{year}-{sequence}`, this series' own — see `services/numbering.ts`. */
    number: string;
    /** The moment this document was issued: the listener's own clock, a moment after the payment or refund it records. */
    issuedAt: Date;
    /**
     * The shop's IANA time zone at issue. The printed date reads in THIS zone, never in today's
     * `NODE_SHOP_TIMEZONE`: a document is a legal record and must read the same on every render.
     */
    timezone: string;
    /** ISO-4217, frozen from the ORDER's own `currency` — never re-read from config. */
    currency: string;
    /** The language every string on the rendered PDF is in — the order's own frozen locale. */
    locale: string;
    /** The order's own `orderNumber`, printed for cross-reference. */
    orderNumber: string;
    /** Absent on an order with no billing address (an admin-created one, which runs no checkout). */
    billingAddress?: InvoiceParty;
    /**
     * When `reap:invoices` removed the buyer block at the end of its tax retention. Set means the
     * block is gone on purpose, so the PDF says why; absent means none was ever frozen.
     */
    buyerErasedAt?: Date;
    seller: InvoiceSeller;
    lines: InvoiceLine[];
    /** The shipping cost frozen at checkout — absent exactly when the order's own field is. */
    shippingCost?: string;
    netTotal: string;
    taxTotal: string;
    shippingNetAmount: string;
    shippingTaxAmount: string;
    /** One row per distinct (VAT category, rate) — BR-CO-17: sums back to `netTotal`/`taxTotal` exactly. */
    taxSummary: OrderTaxSummaryRow[];
    /** Shipping's own slice of `taxSummary`, broken out per (category, rate) — see `orders/domain/tax.ts`. */
    shippingByRate: OrderTaxSummaryRow[];
    /** Every line's gross plus shipping — the amount actually paid. */
    grandTotal: string;
    /**
     * The stamp duty frozen at issue (never part of the buyer's total), when the document's VAT-free
     * lines pass the country's threshold. Absent otherwise, and on a sale, credit or debit record.
     */
    stampDuty?: { amount: string };
    /**
     * Set only on a fiscal document sold across an EU border to a consumer that carries digital
     * content: the buyer's country and the net amount of the digital lines. The count of the EU-wide
     * threshold reads it; frozen at issue because the buyer block is encrypted and cannot be queried.
     */
    digitalSale?: { country: string; net: string };
    /** The settings' PDF title and notice at issue, printed on this document as they were then. */
    pdfTitle?: string;
    pdfNotice?: string;
    /** Delivery to the e-invoice network. Absent on a sale, credit and debit record, which are never sent. */
    transmission?: Transmission;
}

/** Where the e-invoice network has got to with a document. `not_sent` for a provider that sends nothing. */
export type TransmissionStatus = 'not_sent' | 'pending' | 'accepted' | 'rejected';

/** Why the network rejected a document: a fixable data problem, or the buyer refused it. */
export type RejectionKind = 'never_issued' | 'refused_by_buyer';

/** A document's e-invoice delivery. */
export interface Transmission {
    status: TransmissionStatus;
    /** The network's own id for the document, once it holds one. */
    networkId?: string;
    rejectionKind?: RejectionKind;
    rejectionReason?: string;
    /** How many times it was sent. */
    attempts: number;
    lastAttemptAt?: Date;
}

/**
 * What a document is. `invoice` and `credit_note` are the fiscal documents with their own gap-free
 * numbers; `sale_record` is the non-fiscal record of a sale the shop does not invoice, and
 * `credit_record` its non-fiscal reversal, numbered by the sale record's number and a sequence.
 */
export type InvoiceKind = 'invoice' | 'sale_record';

/** What a credit-side document is: see {@link InvoiceKind}. */
export type CreditKind = 'credit_note' | 'credit_record';

/**
 * Whether an invoice is the order's current one. `corrected`: staff corrected the buyer's details,
 * so a credit note cancelled it and a newer invoice took its place. Never deleted: the old one
 * stays as the record of what was once issued.
 */
export type InvoiceStatus = 'issued' | 'corrected';

/** One issued invoice. */
export interface InvoiceDocument extends FrozenTaxDocument, Document {
    /** `issued` for the order's one live invoice; see {@link InvoiceStatus}. */
    status: InvoiceStatus;
    /** An invoice, or the non-fiscal sale record of a sale the shop does not invoice. */
    kind: InvoiceKind;
    /** The invoice this one replaced after a correction. Absent on a first issue. */
    replacesInvoiceId?: Types.ObjectId;
    /**
     * How many return codes a sale record has handed out: every credit record and debit record
     * against it takes the next one, and writing this one row is what keeps two racing from sharing it.
     */
    returnSequence?: number;
}

/** Invoice model type. */
export type InvoiceModel = Model<InvoiceDocument>;

/** Why a credit note was issued: a refund settled, or staff corrected the buyer's details. */
export type CreditNoteReason = 'refund' | 'correction' | 'goodwill' | 'return';

/**
 * One issued credit note — the reversal of ONE refund, or the cancellation of an invoice whose
 * buyer details were corrected. A full refund mirrors the invoice it corrects; a partial one
 * carries only the refunded share, so an order refunded in parts has one credit note per part.
 */
export interface CreditNoteDocument extends FrozenTaxDocument, Document {
    /** A fiscal credit note, or the non-fiscal credit record of a sale record. */
    kind: CreditKind;
    /** A credit record's return code: the sale record's number and a sequence. Absent on a credit note. */
    returnCode?: string;
    reason: CreditNoteReason;
    /**
     * The `payments` refund record this credit note is for — what makes issuing it idempotent.
     * Absent on a `correction`: no money moved.
     */
    refundId?: string;
    /**
     * The outbox event (`order.billing_corrected`) that asked for this correction — what makes a
     * redelivered event issue nothing twice. Present exactly on a `correction`.
     */
    correctionKey?: string;
    /** The invoice this credit note reverses — always present: nothing is refunded before it is invoiced. */
    invoiceId: Types.ObjectId;
    /** The invoice's own number, printed for cross-reference without a lookup. */
    invoiceNumber: string;
}

/** Credit note model type. */
export type CreditNoteModel = Model<CreditNoteDocument>;

/** What a debit-side document is: the fiscal debit note, or the non-fiscal debit record of a sale record. */
export type DebitKind = 'debit_note' | 'debit_record';

/** Why a debit note was issued. Its own type: {@link CreditNoteReason} has no value for it. */
export type DebitNoteReason = 'credit_note_reversed';

/**
 * One issued debit note: the cancellation of ONE credit note (a TD05). It mirrors the credit
 * note's lines, shipping rows, VAT summary and totals, all positive and recomputed by nothing, so
 * the VAT of the two documents cancels to the cent.
 */
export interface DebitNoteDocument extends FrozenTaxDocument, Document {
    /** A fiscal debit note, or the non-fiscal debit record of a sale record. */
    kind: DebitKind;
    /** A debit record's return code: the sale record's number and a sequence. Absent on a debit note. */
    returnCode?: string;
    reason: DebitNoteReason;
    /** The invoice the reversed credit note belongs to. */
    invoiceId: Types.ObjectId;
    /** The invoice's own number, printed for cross-reference without a lookup. */
    invoiceNumber: string;
    /** The credit note this one cancels: unique, since a note is reversed only once. */
    reversesCreditNoteId: Types.ObjectId;
    /** The reversed credit note's number, printed for cross-reference without a lookup. */
    reversesCreditNoteNumber: string;
}

/** Debit note model type. */
export type DebitNoteModel = Model<DebitNoteDocument>;

/** A frozen postal address, embedded on either document — `_id: false`, same as `orders`' own `OrderAddress` embed. */
const partySchema = new Schema<InvoiceParty>(
    {
        fullName: { type: String, required: true },
        street: { type: String, required: true },
        city: { type: String, required: true },
        zip: { type: String, required: true },
        country: { type: String, required: true },
        vatNumber: { type: String },
        taxCode: { type: String },
        networkAddress: {
            type: new Schema(
                { kind: { type: String, required: true }, value: { type: String, required: true } },
                { _id: false }
            )
        }
    },
    { _id: false }
);

/** The seller's identity, embedded — everything but the VAT number is required at boot, so it is required here. */
const sellerSchema = new Schema<InvoiceSeller>(
    {
        legalName: { type: String, required: true },
        vatNumber: { type: String },
        street: { type: String, required: true },
        city: { type: String, required: true },
        zip: { type: String, required: true },
        country: { type: String, required: true }
    },
    { _id: false }
);

/** One frozen line, embedded — `_id: false`, nothing ever addresses a line by its own id. */
const lineSchema = new Schema<InvoiceLine>(
    {
        productId: { type: Schema.Types.ObjectId },
        title: { type: String, required: true },
        quantity: { type: Number, required: true },
        unitPrice: moneyPath({ required: true }),
        taxRate: { type: Number, required: true, min: 0, max: 1 },
        vatCategory: { type: String, enum: Object.values(OrderVatCategory) },
        vatExemptionReason: { type: String },
        vatexCode: { type: String },
        exemptionText: { type: String },
        naturaCode: { type: String },
        legalReference: { type: String },
        requiresShipping: { type: Boolean },
        returnedUnits: { type: Number, min: 0 }
    },
    { _id: false }
);

/** One VAT-rate summary row, embedded — the shape `orders/domain/tax.ts#TaxRateSummary` returns. */
const taxSummaryRowSchema = new Schema<OrderTaxSummaryRow>(
    {
        category: { type: String, enum: Object.values(OrderVatCategory), required: true },
        rate: { type: Number, required: true },
        netAmount: moneyPath({ required: true }),
        taxAmount: moneyPath({ required: true }),
        grossAmount: moneyPath({ required: true })
    },
    { _id: false }
);

/** The fields {@link invoiceSchema} and {@link creditNoteSchema} both declare — kept in one place so neither can drift from the other. */
const frozenTaxDocumentFields = {
    orderId: { type: Schema.Types.ObjectId, required: true },
    number: { type: String, required: true },
    issuedAt: { type: Date, required: true },
    timezone: { type: String, required: true },
    currency: { type: String, required: true },
    locale: { type: String, required: true },
    orderNumber: { type: String, required: true },
    billingAddress: { type: partySchema },
    buyerErasedAt: { type: Date },
    seller: { type: sellerSchema, required: true },
    lines: { type: [lineSchema], required: true },
    shippingCost: moneyPath({ nonNegative: true }),
    netTotal: moneyPath({ required: true }),
    taxTotal: moneyPath({ required: true }),
    shippingNetAmount: moneyPath({ required: true }),
    shippingTaxAmount: moneyPath({ required: true }),
    taxSummary: { type: [taxSummaryRowSchema], required: true },
    shippingByRate: { type: [taxSummaryRowSchema], required: true },
    grandTotal: moneyPath({ required: true }),
    stampDuty: {
        type: new Schema({ amount: moneyPath({ required: true }) }, { _id: false })
    },
    digitalSale: {
        type: new Schema(
            { country: { type: String, required: true }, net: moneyPath({ required: true }) },
            { _id: false }
        )
    },
    pdfTitle: { type: String, maxlength: 200 },
    pdfNotice: { type: String, maxlength: 1000 },
    transmission: {
        type: new Schema(
            {
                status: {
                    type: String,
                    enum: ['not_sent', 'pending', 'accepted', 'rejected'],
                    required: true
                },
                networkId: { type: String },
                rejectionKind: { type: String, enum: ['never_issued', 'refused_by_buyer'] },
                rejectionReason: { type: String },
                attempts: { type: Number, required: true, default: 0 },
                lastAttemptAt: { type: Date }
            },
            { _id: false }
        )
    }
};

/**
 * Mongoose schema for an issued invoice. `timestamps: true` for `createdAt` alone (an operational
 * fact, distinct from `issuedAt`'s legal one); nothing here is ever updated, so `updatedAt` is
 * unused but harmless.
 */
const invoiceSchema = new Schema<InvoiceDocument, InvoiceModel>(
    {
        ...frozenTaxDocumentFields,
        status: { type: String, enum: ['issued', 'corrected'], required: true, default: 'issued' },
        kind: {
            type: String,
            enum: ['invoice', 'sale_record'],
            required: true,
            default: 'invoice'
        },
        replacesInvoiceId: { type: Schema.Types.ObjectId },
        returnSequence: { type: Number }
    },
    { timestamps: true }
);

/**
 * Money is stored as Decimal128 and a lean read hands decimal text back — see `@infrastructure/persistence/decimal-field`.
 */
invoiceSchema.plugin(decimalPlugin);

/**
 * One LIVE invoice per order — `repository.ts`'s own duplicate-key guard is what makes a redelivered
 * event idempotent; this index is what makes that guarantee real at the database, not just in the
 * listener's own logic. Partial on `status: 'issued'`: a corrected invoice stays beside its
 * replacement. The filter is a positive equality because a partial index accepts no `$ne` or
 * `$exists: false`.
 */
invoiceSchema.index(
    { orderId: 1 },
    { name: 'invoices_orderId', unique: true, partialFilterExpression: { status: 'issued' } }
);

// Range scan for the stats read by issue date.
invoiceSchema.index({ issuedAt: 1 }, { name: 'invoices_issuedAt' });

// What the e-invoice sweep reads: the documents the network has not decided yet.
invoiceSchema.index(
    { 'transmission.lastAttemptAt': 1 },
    { name: 'invoices_transmission', partialFilterExpression: { 'transmission.status': 'pending' } }
);

/** Mongoose model for issued invoices. */
export const invoiceModel = model<InvoiceDocument, InvoiceModel>('Invoice', invoiceSchema);

/** Mongoose schema for an issued credit note — every invoice field, plus the invoice it reverses. */
const creditNoteSchema = new Schema<CreditNoteDocument, CreditNoteModel>(
    {
        ...frozenTaxDocumentFields,
        invoiceId: { type: Schema.Types.ObjectId, required: true },
        invoiceNumber: { type: String, required: true },
        kind: {
            type: String,
            enum: ['credit_note', 'credit_record'],
            required: true,
            default: 'credit_note'
        },
        returnCode: { type: String },
        reason: {
            type: String,
            enum: ['refund', 'correction', 'goodwill', 'return'],
            required: true,
            default: 'refund'
        },
        refundId: { type: String },
        correctionKey: { type: String }
    },
    { timestamps: true }
);

/**
 * Money is stored as Decimal128 and a lean read hands decimal text back — see `@infrastructure/persistence/decimal-field`.
 */
creditNoteSchema.plugin(decimalPlugin);

/**
 * One credit note per REFUND — `PAYMENT_REFUNDED` is fired from an at-most-once write, but the
 * event bus promises no de-duplication of its own, so this index is what makes a redelivered
 * event issue nothing twice. An order refunded in parts legitimately has several.
 */
creditNoteSchema.index(
    { refundId: 1 },
    {
        name: 'creditNotes_refundId',
        unique: true,
        // A correction has no refund: only a credit note that names one is held to uniqueness.
        partialFilterExpression: { refundId: { $exists: true } }
    }
);

/**
 * One credit note per CORRECTION event — the same guard for a redelivered `order.billing_corrected`,
 * which would otherwise burn a credit-note number and an invoice number for nothing.
 */
creditNoteSchema.index(
    { correctionKey: 1 },
    {
        name: 'creditNotes_correctionKey',
        unique: true,
        partialFilterExpression: { correctionKey: { $exists: true } }
    }
);

/**
 * One credit record per return code — the code is the sale record's number and a sequence read off
 * a count, so two records issued together would otherwise both take the same one. The loser aborts
 * on this index and its event is retried against the new count, as a lost invoice number is.
 */
creditNoteSchema.index(
    { returnCode: 1 },
    {
        name: 'creditNotes_returnCode',
        unique: true,
        partialFilterExpression: { returnCode: { $exists: true } }
    }
);

// Backs the per-order list `GET /orders/{id}/credit-notes` reads.
creditNoteSchema.index({ orderId: 1, issuedAt: 1 }, { name: 'creditNotes_orderId_issuedAt' });

// Same range scan as `invoices_issuedAt`, over the reversals.
creditNoteSchema.index({ issuedAt: 1 }, { name: 'creditNotes_issuedAt' });

// The e-invoice sweep's read, as for invoices.
creditNoteSchema.index(
    { 'transmission.lastAttemptAt': 1 },
    {
        name: 'creditNotes_transmission',
        partialFilterExpression: { 'transmission.status': 'pending' }
    }
);

/** Mongoose model for issued credit notes. */
export const creditNoteModel = model<CreditNoteDocument, CreditNoteModel>(
    'CreditNote',
    creditNoteSchema
);

/** Mongoose schema for an issued debit note: every credit-note field but the refund, plus the note it cancels. */
const debitNoteSchema = new Schema<DebitNoteDocument, DebitNoteModel>(
    {
        ...frozenTaxDocumentFields,
        invoiceId: { type: Schema.Types.ObjectId, required: true },
        invoiceNumber: { type: String, required: true },
        kind: { type: String, enum: ['debit_note', 'debit_record'], required: true },
        returnCode: { type: String },
        reason: { type: String, enum: ['credit_note_reversed'], required: true },
        reversesCreditNoteId: { type: Schema.Types.ObjectId, required: true },
        reversesCreditNoteNumber: { type: String, required: true }
    },
    { timestamps: true }
);

debitNoteSchema.plugin(decimalPlugin);

/** One debit document per credit note: a note is reversed once, and a lost race aborts on this index. */
debitNoteSchema.index(
    { reversesCreditNoteId: 1 },
    { name: 'debitNotes_reversesCreditNoteId', unique: true }
);

/**
 * One debit record per return code, as for credit records. No index spans the two collections,
 * so a credit record and a debit record racing for one sequence are kept apart by the write both
 * take on the sale record (`returnSequence`).
 */
debitNoteSchema.index(
    { returnCode: 1 },
    {
        name: 'debitNotes_returnCode',
        unique: true,
        partialFilterExpression: { returnCode: { $exists: true } }
    }
);

// Backs the per-order list the documents read uses.
debitNoteSchema.index({ orderId: 1, issuedAt: 1 }, { name: 'debitNotes_orderId_issuedAt' });

// Range scan for the stats, as for the other two collections.
debitNoteSchema.index({ issuedAt: 1 }, { name: 'debitNotes_issuedAt' });

// The e-invoice sweep's read, as for invoices.
debitNoteSchema.index(
    { 'transmission.lastAttemptAt': 1 },
    {
        name: 'debitNotes_transmission',
        partialFilterExpression: { 'transmission.status': 'pending' }
    }
);

/** Mongoose model for issued debit notes. */
export const debitNoteModel = model<DebitNoteDocument, DebitNoteModel>(
    'DebitNote',
    debitNoteSchema
);

/** One document per calendar year, holding a numbering series' running sequence. */
export interface NumberCounterDocument extends Document<number> {
    seq: number;
}

/** Mongoose model type for a numbering counter. */
export type NumberCounterModel = Model<NumberCounterDocument>;

/** The counter schema both series share — only the collection (model name) differs between them. */
const numberCounterSchema = new Schema<NumberCounterDocument, NumberCounterModel>({
    _id: { type: Number },
    seq: { type: Number, required: true, default: 0 }
});

/** The invoice series' own counter — independent from `orders`' `orderNumberCounterModel`. */
export const invoiceNumberCounterModel = model<NumberCounterDocument, NumberCounterModel>(
    'InvoiceNumberCounter',
    numberCounterSchema
);

/** The sale-record series' own counter: a sale record is no invoice, so it never borrows an invoice number. */
export const saleRecordNumberCounterModel = model<NumberCounterDocument, NumberCounterModel>(
    'SaleRecordNumberCounter',
    numberCounterSchema
);

/** The credit-note series' own counter — independent from both the invoice and the order series. */
export const creditNoteNumberCounterModel = model<NumberCounterDocument, NumberCounterModel>(
    'CreditNoteNumberCounter',
    numberCounterSchema
);

/** A stored invoicing setting entry as a repository search answers it: the wire shape, the date still an instant. */
export type InvoicingSettingRow = Omit<InvoicingSetting, 'createdAt'> & { createdAt: Date };

/** The stored document of a setting entry: its wire fields without `id`, plus Mongoose's. */
export type InvoicingSettingDocument = Omit<InvoicingSettingRow, 'id'> & Document;

/**
 * The shop's invoicing settings: dated, add-only entries, the newest in force. Nothing is ever
 * updated, so there is no `updatedAt`; who added each and when is the log.
 */
export const invoicingSettingSchema = new Schema<
    InvoicingSettingDocument,
    Model<InvoicingSettingDocument>
>({
    pdfTitle: { type: String, maxlength: 200 },
    pdfNotice: { type: String, maxlength: 1000 },
    consumerInvoicePolicy: {
        type: String,
        enum: ['always', 'on_request', 'never'] satisfies InvoicingPolicy[],
        required: true
    },
    askedIds: {
        type: [String],
        enum: ['tax_code', 'vat_number', 'network_address'] satisfies BuyerIdKind[],
        required: true
    },
    // Decimal text in the shop's currency: compared as minor units, never as a float.
    stopMark: { type: String, required: true },
    createdAt: { type: Date, required: true },
    createdBy: { type: String, required: true, maxlength: 64 }
});

invoicingSettingSchema.index({ createdAt: -1, _id: -1 });

/** Normalizes a serialized setting entry (`_id` to `id`, `__v` dropped), for lean results too. */
export const applyInvoicingSettingTransform = applySerialization(invoicingSettingSchema);

/** The invoicing settings model. */
export const invoicingSettingModel = model<InvoicingSettingDocument>(
    'InvoicingSetting',
    invoicingSettingSchema
);
