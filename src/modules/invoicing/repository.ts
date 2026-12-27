/**
 * @module
 * Persistence for invoices, credit notes, debit notes and their numbering counters. Hand-written rather
 * than `@infrastructure/persistence/create-repository`'s generic CRUD: neither document is ever
 * searched, paginated, updated or deleted — each is written once and read back by `orderId` — so
 * the generic factory would buy nothing this module needs.
 */

import { reencryptOf } from '@infrastructure/security/reencrypt';
import {
    createRepository,
    type AppendOnlyLedger
} from '@infrastructure/persistence/create-repository';
import { bucketOf, type ReportWindow } from '@infrastructure/persistence/report';
import { incrementYearlyCounter } from '@infrastructure/persistence/yearly-counter';
import { Types } from 'mongoose';
import type { ClientSession, Document, Model } from 'mongoose';
import {
    applyInvoicingSettingTransform,
    invoiceModel,
    invoicingSettingModel,
    creditNoteModel,
    debitNoteModel,
    invoiceNumberCounterModel,
    creditNoteNumberCounterModel,
    saleRecordNumberCounterModel
} from './model';
import type {
    CreditKind,
    FrozenTaxDocument,
    InvoiceDocument,
    InvoiceKind,
    InvoicingSettingDocument,
    InvoicingSettingRow,
    CreditNoteDocument,
    CreditNoteReason,
    DebitKind,
    DebitNoteDocument,
    DebitNoteReason,
    Transmission
} from './model';
import type { InvoiceDocumentKind } from './pii';

/**
 * The order's live invoice, if one has been issued: the one no correction has cancelled.
 * @param orderId - the order to look up
 * @param session - the caller's transaction, when the answer must be what that transaction sees
 */
const findInvoiceByOrderId = (
    orderId: string,
    session?: ClientSession
): Promise<InvoiceDocument | null> =>
    invoiceModel
        .findOne({ orderId: new Types.ObjectId(orderId), status: 'issued' })
        .session(session ?? null)
        .exec();

/**
 * Every invoice ever issued for an order, oldest first: the live one and each one a correction
 * cancelled. What the buyer's data export lists.
 * @param orderId - the order to look up
 */
const findInvoicesByOrderId = (orderId: string): Promise<InvoiceDocument[]> =>
    invoiceModel
        .find({ orderId: new Types.ObjectId(orderId) })
        .sort({ issuedAt: 1, _id: 1 })
        .exec();

/**
 * Mark a live invoice as cancelled by a correction. Conditional on it still being live, so two
 * corrections reading the same invoice cannot both cancel it.
 * @param id - the invoice's `_id`
 * @param session - the correction's transaction, so the flip commits with the new invoice
 * @returns whether this call cancelled it
 */
const markInvoiceCorrected = (id: Types.ObjectId, session: ClientSession): Promise<boolean> =>
    invoiceModel
        .updateOne({ _id: id, status: 'issued' }, { $set: { status: 'corrected' } }, { session })
        .exec()
        .then(({ modifiedCount }) => modifiedCount === 1);

/**
 * Take the next sequence of a sale record's return codes, from one counter every credit-side record
 * against it (a credit record, a debit record) draws from. Two of them racing write the same row, so
 * the loser's transaction conflicts and runs again against the new value.
 * @param id - the sale record's `_id`
 * @param session - the transaction that inserts the record
 * @returns the sequence this record takes, from 1
 */
const nextReturnSequence = (id: Types.ObjectId, session: ClientSession): Promise<number> =>
    invoiceModel
        .findOneAndUpdate(
            { _id: id },
            { $inc: { returnSequence: 1 } },
            { returnDocument: 'after', session }
        )
        .orFail()
        .exec()
        // `$inc` just wrote the field, so the returned document carries it.
        .then((saleRecord) => saleRecord.returnSequence!);

/** One bucket of one currency, summed. The sums are decimals as Mongo returns them. */
export interface DocumentBucketRow {
    currency: string;
    bucket: Date;
    documents: number;
    goodsNet: unknown;
    shippingNet: unknown;
    tax: unknown;
    gross: unknown;
}

/**
 * Documents issued in a window, summed per currency and bucket. Goods are `netTotal`, which is
 * goods only: shipping's net is stored beside it. The documents of a correction (the cancelling
 * credit note and the replacing invoice) are left out: together they net to nothing, and the
 * cancelled original stays counted.
 *
 * @param model - the invoice or credit-note collection
 * @param window - the half-open window and the bucket size
 * @param notCorrection - the filter that drops the collection's correction documents
 */
const sumDocuments = <TDocument extends Document>(
    model: Model<TDocument>,
    window: ReportWindow,
    notCorrection: Record<string, unknown>
): Promise<DocumentBucketRow[]> =>
    model
        .aggregate<{
            _id: { currency: string; bucket: Date };
            documents: number;
            goodsNet: unknown;
            shippingNet: unknown;
            tax: unknown;
            gross: unknown;
        }>([
            { $match: { issuedAt: { $gte: window.from, $lt: window.to }, ...notCorrection } },
            {
                $group: {
                    _id: { currency: '$currency', bucket: bucketOf('$issuedAt', window) },
                    documents: { $sum: 1 },
                    goodsNet: { $sum: '$netTotal' },
                    shippingNet: { $sum: '$shippingNetAmount' },
                    tax: { $sum: '$taxTotal' },
                    gross: { $sum: '$grandTotal' }
                }
            }
        ])
        .exec()
        .then((rows) =>
            rows.map(({ _id, ...sums }) => ({
                currency: _id.currency,
                bucket: _id.bucket,
                ...sums
            }))
        );

/**
 * A document's own `_id`, chosen by the caller before the insert.
 * Allocated outside the transaction that writes it, so a retried transaction reuses the same id.
 */
interface WithId {
    _id: Types.ObjectId;
}

/**
 * Insert a new invoice. A second invoice for one order is refused by the schema's own unique
 * index with a duplicate-key error: the caller reads the winner back once its transaction aborts.
 * @param fields - every frozen field the invoice is issued with, and its pre-allocated `_id`
 * @param session - the transaction that also allocated the invoice's number; required, since the
 *   number is only safe to take inside the unit that inserts the document
 * @returns the inserted invoice
 */
const insertInvoice = (
    fields: FrozenTaxDocument & WithId & { kind: InvoiceKind; replacesInvoiceId?: Types.ObjectId },
    session: ClientSession
): Promise<InvoiceDocument> =>
    /**
     * Mongoose `create` with an array is the only form that takes `{ session }`; it resolves an array.
     * https://mongoosejs.com/docs/api/model.html#Model.create()
     */
    invoiceModel.create([fields], { session }).then(([invoice]) => invoice);

/**
 * Every credit note issued for an order, oldest first — one per refund.
 * @param orderId - the order to look up
 */
const findCreditNotesByOrderId = (orderId: string): Promise<CreditNoteDocument[]> =>
    creditNoteModel
        .find({ orderId: new Types.ObjectId(orderId) })
        .sort({ issuedAt: 1, _id: 1 })
        .exec();

/**
 * One credit note, addressed within its order — an id that belongs to another order is `null`, the
 * same as an id that does not exist.
 * @param orderId - the order the credit note must belong to
 */
const findCreditNoteById = (
    orderId: string,
    creditNoteId: string
): Promise<CreditNoteDocument | null> =>
    creditNoteModel
        .findOne({
            _id: new Types.ObjectId(creditNoteId),
            orderId: new Types.ObjectId(orderId)
        })
        .exec();

/**
 * The credit notes that still stand against one invoice, oldest first: what is taken off it. A note
 * a debit note reversed is left out. A debit note mirrors its note, so leaving the note out is the
 * same as adding the debit note back, and every reader of what an invoice has left (the credit
 * routes, a correction, the stats) is right without knowing debit notes exist.
 * @param invoiceId - the invoice's `_id`, which each credit note stores as `invoiceId`
 * @param session - the caller's transaction, when what it reads must be what that transaction sees
 */
const findCreditNotesByInvoiceId = (
    invoiceId: Types.ObjectId,
    session?: ClientSession
): Promise<CreditNoteDocument[]> =>
    debitNoteModel
        .distinct('reversesCreditNoteId', { invoiceId })
        .session(session ?? null)
        .exec()
        .then((reversed) =>
            creditNoteModel
                .find({ invoiceId, _id: { $nin: reversed } })
                .sort({ issuedAt: 1, _id: 1 })
                .session(session ?? null)
                .exec()
        );

/**
 * The ids of the credit notes of an order that a debit note reversed.
 * @param orderId - the order to look up
 */
const findReversedCreditNoteIds = (orderId: string): Promise<string[]> =>
    debitNoteModel
        .distinct('reversesCreditNoteId', { orderId: new Types.ObjectId(orderId) })
        .exec()
        .then((ids) => ids.map(String));

/**
 * The credit note a correction event already issued, if any: what a redelivery reads back.
 * @param correctionKey - the `order.billing_corrected` outbox event's id
 */
const findCreditNoteByCorrectionKey = (correctionKey: string): Promise<CreditNoteDocument | null> =>
    creditNoteModel.findOne({ correctionKey }).exec();

/**
 * The credit note issued for one refund, if any.
 * @param refundId - the `payments` refund record
 * @param session - the reading transaction, when the read must see its own writes
 */
const findCreditNoteByRefundId = (
    refundId: string,
    session?: ClientSession
): Promise<CreditNoteDocument | null> =>
    creditNoteModel
        .findOne({ refundId })
        .session(session ?? null)
        .exec();

/**
 * Insert a new credit note. A second one for one refund is refused by the unique `refundId` index,
 * for the same reason as {@link insertInvoice}: `PAYMENT_REFUNDED` is fired from an at-most-once
 * write, but the event bus itself promises no de-duplication of its own.
 * @param fields - every frozen field, plus the invoice this credit note reverses, its refund and
 *   its pre-allocated `_id`
 * @param session - the transaction that also allocated the credit note's number; required, for
 *   the same reason as {@link insertInvoice}
 */
const insertCreditNote = (
    fields: FrozenTaxDocument &
        WithId & {
            invoiceId: Types.ObjectId;
            invoiceNumber: string;
            kind: CreditKind;
            returnCode?: string;
            reason: CreditNoteReason;
            refundId?: string;
            correctionKey?: string;
        },
    session: ClientSession
): Promise<CreditNoteDocument> =>
    creditNoteModel.create([fields], { session }).then(([creditNote]) => creditNote);

/**
 * Every debit note issued for an order, oldest first.
 * @param orderId - the order to look up
 */
const findDebitNotesByOrderId = (orderId: string): Promise<DebitNoteDocument[]> =>
    debitNoteModel
        .find({ orderId: new Types.ObjectId(orderId) })
        .sort({ issuedAt: 1, _id: 1 })
        .exec();

/**
 * One debit note, addressed within its order — another order's id is `null`, like an unknown one.
 * @param orderId - the order the debit note must belong to
 */
const findDebitNoteById = (
    orderId: string,
    debitNoteId: string
): Promise<DebitNoteDocument | null> =>
    debitNoteModel
        .findOne({
            _id: new Types.ObjectId(debitNoteId),
            orderId: new Types.ObjectId(orderId)
        })
        .exec();

/**
 * The debit document that reverses one credit note, if any: what a lost race reads back, and what
 * tells a note already reversed.
 * @param creditNoteId - the reversed credit note's `_id`
 * @param session - the reading transaction, when the read must see its own writes
 */
const findDebitNoteByCreditNoteId = (
    creditNoteId: Types.ObjectId,
    session?: ClientSession
): Promise<DebitNoteDocument | null> =>
    debitNoteModel
        .findOne({ reversesCreditNoteId: creditNoteId })
        .session(session ?? null)
        .exec();

/**
 * Insert a debit note. A second one for one credit note is refused by the unique
 * `reversesCreditNoteId` index.
 * @param fields - every frozen field, the note it cancels and its pre-allocated `_id`
 * @param session - the transaction that also allocated the number; required, as for a credit note
 */
const insertDebitNote = (
    fields: FrozenTaxDocument &
        WithId & {
            invoiceId: Types.ObjectId;
            invoiceNumber: string;
            kind: DebitKind;
            returnCode?: string;
            reason: DebitNoteReason;
            reversesCreditNoteId: Types.ObjectId;
            reversesCreditNoteNumber: string;
        },
    session: ClientSession
): Promise<DebitNoteDocument> =>
    debitNoteModel.create([fields], { session }).then(([debitNote]) => debitNote);

/**
 * One document of an order, looked up across invoices (sale records included), credit notes
 * (credit records included) and debit notes (debit records included): what
 * `GET /orders/{id}/documents/{documentId}` and the send route read.
 * @param orderId - the order the document must belong to
 * @param documentId - the document's `_id`
 * @returns the document with the collection it was found in, or `null`
 */
const findDocumentOfOrder = (
    orderId: string,
    documentId: string
): Promise<
    | { collection: 'invoice'; document: InvoiceDocument }
    | { collection: 'credit-note'; document: CreditNoteDocument }
    | { collection: 'debit-note'; document: DebitNoteDocument }
    | null
> => {
    const match = {
        _id: new Types.ObjectId(documentId),
        orderId: new Types.ObjectId(orderId)
    };
    return invoiceModel
        .findOne(match)
        .exec()
        .then((invoice) =>
            invoice
                ? { collection: 'invoice' as const, document: invoice }
                : creditNoteModel
                      .findOne(match)
                      .exec()
                      .then((note) =>
                          note
                              ? { collection: 'credit-note' as const, document: note }
                              : debitNoteModel
                                    .findOne(match)
                                    .exec()
                                    .then((debit) =>
                                        debit
                                            ? { collection: 'debit-note' as const, document: debit }
                                            : null
                                    )
                      )
        );
};

/**
 * The delivery-state write of one collection. Generic over the model, as `sumDocuments` is, because
 * a union of the model types does not type-check in Mongoose.
 * @param model - the invoice, credit-note or debit-note collection
 */
const transmissionWriterOf =
    <TDocument extends Document>(model: Model<TDocument>) =>
    (id: Types.ObjectId, transmission: Transmission, session?: ClientSession): Promise<void> =>
        model
            .updateOne({ _id: id }, { $set: { transmission } }, { session })
            .exec()
            .then(() => undefined);

/** The delivery-state write of each collection, by kind. */
const transmissionWriters = {
    invoice: transmissionWriterOf(invoiceModel),
    'credit-note': transmissionWriterOf(creditNoteModel),
    'debit-note': transmissionWriterOf(debitNoteModel)
};

/**
 * Write a document's e-invoice delivery state.
 * @param kind - which collection
 * @param id - the document's `_id`
 * @param transmission - the new state
 * @param session - joins the write to the caller's transaction, so an outbox row rides with it
 */
const writeTransmission = (
    kind: InvoiceDocumentKind,
    id: Types.ObjectId,
    transmission: Transmission,
    session?: ClientSession
): Promise<void> => transmissionWriters[kind](id, transmission, session);

/**
 * The documents whose delivery the network has not decided yet, oldest attempt first.
 * @param limit - how many of each collection a sweep takes
 */
const findPendingTransmissions = (
    limit: number
): Promise<{
    invoices: InvoiceDocument[];
    creditNotes: CreditNoteDocument[];
    debitNotes: DebitNoteDocument[];
}> =>
    Promise.all([
        invoiceModel
            .find({ 'transmission.status': 'pending' })
            .sort({ 'transmission.lastAttemptAt': 1 })
            .limit(limit)
            .exec(),
        creditNoteModel
            .find({ 'transmission.status': 'pending' })
            .sort({ 'transmission.lastAttemptAt': 1 })
            .limit(limit)
            .exec(),
        debitNoteModel
            .find({ 'transmission.status': 'pending' })
            .sort({ 'transmission.lastAttemptAt': 1 })
            .limit(limit)
            .exec()
    ]).then(([invoices, creditNotes, debitNotes]) => ({ invoices, creditNotes, debitNotes }));

/**
 * The net amount of cross-border digital sales, as the documents froze it: invoices and sale
 * records and debit documents issued in the window, less the credit notes and credit records issued in it.
 * @param window - the half-open window of `issuedAt`
 * @returns the two sums as stored decimals, `null` when nothing was issued in the window
 */
const sumDigitalSales = (window: {
    from: Date;
    to: Date;
}): Promise<{ issued: unknown; debited: unknown; credited: unknown }> => {
    const sumOf = <TDocument extends Document>(model: Model<TDocument>): Promise<unknown> =>
        model
            .aggregate<{ net: unknown }>([
                {
                    $match: {
                        issuedAt: { $gte: window.from, $lt: window.to },
                        digitalSale: { $exists: true }
                    }
                },
                { $group: { _id: null, net: { $sum: '$digitalSale.net' } } }
            ])
            .exec()
            .then((rows) => rows.at(0)?.net ?? '0');
    return Promise.all([sumOf(invoiceModel), sumOf(debitNoteModel), sumOf(creditNoteModel)]).then(
        ([issued, debited, credited]) => ({ issued, debited, credited })
    );
};

/** One quarter's frozen stamps, split by whether SdI accepted the document. */
export interface StampQuarterRow {
    quarter: number;
    accepted: unknown;
    other: unknown;
}

/**
 * The stamps frozen on documents issued in a year window, per calendar quarter of the shop's zone,
 * split by the document's delivery status. A document with no `transmission` is "other".
 *
 * @param model - the invoice or credit-note collection
 * @param window - the year, as a half-open window
 * @param timezone - the shop's zone, whose calendar the quarters follow
 */
const sumStamps = <TDocument extends Document>(
    model: Model<TDocument>,
    window: { from: Date; to: Date },
    timezone: string
): Promise<StampQuarterRow[]> =>
    model
        .aggregate<{ _id: number; accepted: unknown; other: unknown }>([
            {
                $match: {
                    issuedAt: { $gte: window.from, $lt: window.to },
                    stampDuty: { $exists: true }
                }
            },
            {
                $group: {
                    _id: { $ceil: { $divide: [{ $month: { date: '$issuedAt', timezone } }, 3] } },
                    accepted: {
                        $sum: {
                            $cond: [
                                { $eq: ['$transmission.status', 'accepted'] },
                                '$stampDuty.amount',
                                0
                            ]
                        }
                    },
                    other: {
                        $sum: {
                            $cond: [
                                { $eq: ['$transmission.status', 'accepted'] },
                                0,
                                '$stampDuty.amount'
                            ]
                        }
                    }
                }
            }
        ])
        .exec()
        .then((rows) =>
            rows.map(({ _id, accepted, other }) => ({ quarter: _id, accepted, other }))
        );

/** What the documents of one collection say of one product on one order in a window. */
export interface CreditedLineRow {
    orderId: string;
    productId: string;
    title: string;
    currency: string;
    /** Returned units on the documents of one collection (credit or debit notes); goodwill adds none. */
    units: number;
    /** Gross of the goods lines, divided by their own VAT rate: the documents' net. */
    net: unknown;
}

/** One line's net-of-VAT amount as a decimal: quantity × gross unit price ÷ (1 + the line's rate). */
const CREDIT_LINE_NET = {
    $multiply: [
        { $toDecimal: '$lines.quantity' },
        {
            $divide: [
                '$lines.unitPrice',
                { $add: [{ $toDecimal: 1 }, { $toDecimal: '$lines.taxRate' }] }
            ]
        }
    ]
};

/**
 * The product lines of a window's documents, per order and product: what credit notes and credit
 * records took back, a correction's cancelling note left out, or what debit notes put back. A line
 * with no product (a goodwill share) belongs to no product and is not here.
 *
 * @param model - the credit-note or debit-note collection
 * @param window - the half-open window
 */
const sumProductLines = <TDocument extends Document>(
    model: Model<TDocument>,
    window: { from: Date; to: Date }
): Promise<CreditedLineRow[]> =>
    model
        .aggregate<{
            _id: { orderId: Types.ObjectId; productId: Types.ObjectId; currency: string };
            title: string;
            units: number;
            net: unknown;
        }>([
            {
                $match: {
                    issuedAt: { $gte: window.from, $lt: window.to },
                    reason: { $ne: 'correction' }
                }
            },
            { $unwind: '$lines' },
            { $match: { 'lines.productId': { $exists: true } } },
            {
                $group: {
                    _id: {
                        orderId: '$orderId',
                        productId: '$lines.productId',
                        currency: '$currency'
                    },
                    title: { $first: '$lines.title' },
                    units: { $sum: { $ifNull: ['$lines.returnedUnits', 0] } },
                    net: { $sum: CREDIT_LINE_NET }
                }
            }
        ])
        .exec()
        .then((rows) =>
            rows.map((row) => ({
                orderId: String(row._id.orderId),
                productId: String(row._id.productId),
                title: row.title,
                currency: row._id.currency,
                units: row.units,
                net: row.net
            }))
        );

/** Returned units on the documents of one collection, in one bucket of one currency. */
export interface CreditedUnitsRow {
    currency: string;
    bucket: Date;
    units: number;
}

/**
 * The returned units on a window's documents per currency and bucket, dated by the document's own
 * `issuedAt`, a correction's cancelling note left out. One product, or every one.
 *
 * @param model - the credit-note or debit-note collection
 * @param window - the half-open window and the bucket size
 * @param productId - narrow to one product
 */
const sumReturnedUnits = <TDocument extends Document>(
    model: Model<TDocument>,
    window: ReportWindow,
    productId?: string
): Promise<CreditedUnitsRow[]> =>
    model
        .aggregate<{ _id: { currency: string; bucket: Date }; units: number }>([
            {
                $match: {
                    issuedAt: { $gte: window.from, $lt: window.to },
                    reason: { $ne: 'correction' }
                }
            },
            { $unwind: '$lines' },
            {
                $match: {
                    'lines.returnedUnits': { $gt: 0 },
                    ...(productId === undefined
                        ? {}
                        : { 'lines.productId': new Types.ObjectId(productId) })
                }
            },
            {
                $group: {
                    _id: { currency: '$currency', bucket: bucketOf('$issuedAt', window) },
                    units: { $sum: '$lines.returnedUnits' }
                }
            }
        ])
        .exec()
        .then((rows) => rows.map(({ _id, units }) => ({ ..._id, units })));

/** What the retention rule reads from a document that still holds a buyer block. */
export interface BuyerBearingDocument {
    _id: Types.ObjectId;
    issuedAt: Date;
    timezone: string;
}

/**
 * The buyer sweep's two queries over one collection. Generic over the model, as `sumDocuments`
 * is, because a union of the two model types does not type-check in Mongoose.
 *
 * @param model - the invoice or credit-note collection
 */
const buyerSweepOf = <TDocument extends Document>(model: Model<TDocument>) => ({
    // Reads the `issuedAt` index; the exact due rule runs on what comes back.
    findBefore: (bound: Date): Promise<BuyerBearingDocument[]> =>
        model
            .find({ issuedAt: { $lt: bound }, billingAddress: { $exists: true } })
            .select('issuedAt timezone')
            .lean<BuyerBearingDocument[]>()
            .exec(),
    // The filter repeats "still has a block", so a second or racing run changes nothing.
    erase: (ids: Types.ObjectId[], at: Date): Promise<number> =>
        model
            .updateMany(
                { _id: { $in: ids }, billingAddress: { $exists: true } },
                { $unset: { billingAddress: 1 }, $set: { buyerErasedAt: at } }
            )
            .exec()
            .then(({ modifiedCount }) => modifiedCount)
});

/** The buyer sweep of each collection, by kind. */
const buyerSweeps = {
    invoice: buyerSweepOf(invoiceModel),
    'credit-note': buyerSweepOf(creditNoteModel),
    'debit-note': buyerSweepOf(debitNoteModel)
};

/**
 * Documents issued before `bound` that still hold a buyer block.
 *
 * @param kind - which collection
 * @param bound - exclusive upper bound on `issuedAt`
 */
const findBuyerBearingBefore = (
    kind: InvoiceDocumentKind,
    bound: Date
): Promise<BuyerBearingDocument[]> => buyerSweeps[kind].findBefore(bound);

/**
 * Unsets the buyer block of the given documents and stamps when.
 *
 * @param kind - which collection
 * @param ids - the documents to blank
 * @param at - the moment recorded as `buyerErasedAt`
 * @returns how many documents were changed
 */
const eraseBuyers = (kind: InvoiceDocumentKind, ids: Types.ObjectId[], at: Date): Promise<number> =>
    buyerSweeps[kind].erase(ids, at);

/** Invoicing's own repository — no generic CRUD, see the module docblock. */
export const invoicingRepository = {
    reencryptInvoices: reencryptOf(invoiceModel),
    reencryptCreditNotes: reencryptOf(creditNoteModel),
    reencryptDebitNotes: reencryptOf(debitNoteModel),
    findInvoiceByOrderId,
    findInvoicesByOrderId,
    markInvoiceCorrected,
    findCreditNotesByInvoiceId,
    findReversedCreditNoteIds,
    findCreditNoteByCorrectionKey,
    findBuyerBearingBefore,
    eraseBuyers,
    sumInvoices: (window: ReportWindow) =>
        sumDocuments(invoiceModel, window, { replacesInvoiceId: { $exists: false } }),
    sumCreditNotes: (window: ReportWindow) =>
        sumDocuments(creditNoteModel, window, { reason: { $ne: 'correction' } }),
    sumDebitNotes: (window: ReportWindow) => sumDocuments(debitNoteModel, window, {}),
    sumCreditedLines: (window: { from: Date; to: Date }) =>
        sumProductLines(creditNoteModel, window),
    sumDebitedLines: (window: { from: Date; to: Date }) => sumProductLines(debitNoteModel, window),
    sumCreditedUnits: (window: ReportWindow, productId?: string) =>
        sumReturnedUnits(creditNoteModel, window, productId),
    sumDebitedUnits: (window: ReportWindow, productId?: string) =>
        sumReturnedUnits(debitNoteModel, window, productId),
    insertInvoice,
    findCreditNotesByOrderId,
    findCreditNoteById,
    findCreditNoteByRefundId,
    insertCreditNote,
    /**
     * Required session: the number and the insert must commit or abort together, or the gap-free
     * series loses a number (VAT Directive Art. 226(2)).
     */
    incrementInvoiceNumberCounter: (year: number, session: ClientSession): Promise<number> =>
        incrementYearlyCounter(invoiceNumberCounterModel, year, session),
    incrementCreditNoteNumberCounter: (year: number, session: ClientSession): Promise<number> =>
        incrementYearlyCounter(creditNoteNumberCounterModel, year, session),
    incrementSaleRecordNumberCounter: (year: number, session: ClientSession): Promise<number> =>
        incrementYearlyCounter(saleRecordNumberCounterModel, year, session),
    findDebitNotesByOrderId,
    findDebitNoteById,
    findDebitNoteByCreditNoteId,
    insertDebitNote,
    nextReturnSequence,
    findDocumentOfOrder,
    writeTransmission,
    findPendingTransmissions,
    sumDigitalSales,
    sumInvoiceStamps: (window: { from: Date; to: Date }, timezone: string) =>
        sumStamps(invoiceModel, window, timezone),
    sumCreditNoteStamps: (window: { from: Date; to: Date }, timezone: string) =>
        sumStamps(creditNoteModel, window, timezone),
    sumDebitNoteStamps: (window: { from: Date; to: Date }, timezone: string) =>
        sumStamps(debitNoteModel, window, timezone)
};

/** The invoicing settings: dated, add-only entries, the newest in force. */
export const invoicingSettingRepository: AppendOnlyLedger<
    InvoicingSettingDocument,
    InvoicingSettingRow
> & {
    /** Whether no entry was ever added. */
    isEmpty: () => Promise<boolean>;
    /** The newest entry, or none. */
    newest: () => Promise<InvoicingSettingRow | undefined>;
} = (() => {
    const base = createRepository<InvoicingSettingDocument, InvoicingSettingRow>(
        invoicingSettingModel,
        { transform: applyInvoicingSettingTransform }
    );
    return {
        create: base.create,
        search: base.search,
        isEmpty: () => invoicingSettingModel.exists({}).then((found) => found === null),
        newest: () =>
            invoicingSettingModel
                .findOne({})
                .sort({ createdAt: -1, _id: -1 })
                .lean()
                .exec()
                .then((row) => base.normalize(row ? [row] : []).at(0))
    };
})();
