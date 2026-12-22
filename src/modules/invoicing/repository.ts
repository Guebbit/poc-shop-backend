/**
 * @module
 * Persistence for invoices, credit notes and their two numbering counters. Hand-written rather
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
 * The credit notes that reverse one invoice, oldest first: what is already taken off it.
 * @param invoiceId - the invoice's `_id`, which each credit note stores as `invoiceId`
 * @param session - the caller's transaction, when what it reads must be what that transaction sees
 */
const findCreditNotesByInvoiceId = (
    invoiceId: Types.ObjectId,
    session?: ClientSession
): Promise<CreditNoteDocument[]> =>
    creditNoteModel
        .find({ invoiceId })
        .sort({ issuedAt: 1, _id: 1 })
        .session(session ?? null)
        .exec();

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
 * The credit records already written against one sale record: what the next one's return code
 * sequence counts from.
 * @param invoiceId - the sale record's `_id`
 * @param session - the issuing transaction
 */
const countCreditRecords = (invoiceId: Types.ObjectId, session: ClientSession): Promise<number> =>
    creditNoteModel.countDocuments({ invoiceId, kind: 'credit_record' }).session(session).exec();

/**
 * One document of an order, looked up across invoices (sale records included) and credit notes
 * (credit records included): what `GET /orders/{id}/documents/{documentId}` and the send route read.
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
                          note ? { collection: 'credit-note' as const, document: note } : null
                      )
        );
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
): Promise<void> =>
    (kind === 'invoice'
        ? invoiceModel.updateOne({ _id: id }, { $set: { transmission } }, { session }).exec()
        : creditNoteModel.updateOne({ _id: id }, { $set: { transmission } }, { session }).exec()
    ).then(() => undefined);

/**
 * The documents whose delivery the network has not decided yet, oldest attempt first.
 * @param limit - how many of each collection a sweep takes
 */
const findPendingTransmissions = (
    limit: number
): Promise<{ invoices: InvoiceDocument[]; creditNotes: CreditNoteDocument[] }> =>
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
            .exec()
    ]).then(([invoices, creditNotes]) => ({ invoices, creditNotes }));

/**
 * The net amount of cross-border digital sales, as the documents froze it: invoices and sale
 * records issued in the window, less the credit notes and credit records issued in it.
 * @param window - the half-open window of `issuedAt`
 * @returns the two sums as stored decimals, `null` when nothing was issued in the window
 */
const sumDigitalSales = (window: {
    from: Date;
    to: Date;
}): Promise<{ issued: unknown; credited: unknown }> => {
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
    return Promise.all([sumOf(invoiceModel), sumOf(creditNoteModel)]).then(
        ([issued, credited]) => ({ issued, credited })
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

/** What the credit documents took back of one product on one order in a window. */
export interface CreditedLineRow {
    orderId: string;
    productId: string;
    title: string;
    currency: string;
    /** Units taken back; a goodwill line names no product, so it adds none. */
    units: number;
    /** Gross of the goods lines, divided by their own VAT rate: the net the note took off. */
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
 * What credit documents took back per order and product in a window: the product lines of every
 * credit note and credit record, a correction's cancelling note left out. A line with no product
 * (a goodwill share) belongs to no product and is not here.
 *
 * @param window - the half-open window
 */
const sumCreditedLines = (window: { from: Date; to: Date }): Promise<CreditedLineRow[]> =>
    creditNoteModel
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

/** The units credit documents took back in one bucket of one currency. */
export interface CreditedUnitsRow {
    currency: string;
    bucket: Date;
    units: number;
}

/**
 * The units credit documents took back per currency and bucket, dated by the note's own
 * `issuedAt`, a correction's cancelling note left out. One product, or every one.
 *
 * @param window - the half-open window and the bucket size
 * @param productId - narrow to one product
 */
const sumCreditedUnits = (window: ReportWindow, productId?: string): Promise<CreditedUnitsRow[]> =>
    creditNoteModel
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
    'credit-note': buyerSweepOf(creditNoteModel)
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
    findInvoiceByOrderId,
    findInvoicesByOrderId,
    markInvoiceCorrected,
    findCreditNotesByInvoiceId,
    findCreditNoteByCorrectionKey,
    findBuyerBearingBefore,
    eraseBuyers,
    sumInvoices: (window: ReportWindow) =>
        sumDocuments(invoiceModel, window, { replacesInvoiceId: { $exists: false } }),
    sumCreditNotes: (window: ReportWindow) =>
        sumDocuments(creditNoteModel, window, { reason: { $ne: 'correction' } }),
    sumCreditedLines,
    sumCreditedUnits,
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
    countCreditRecords,
    findDocumentOfOrder,
    writeTransmission,
    findPendingTransmissions,
    sumDigitalSales,
    sumInvoiceStamps: (window: { from: Date; to: Date }, timezone: string) =>
        sumStamps(invoiceModel, window, timezone),
    sumCreditNoteStamps: (window: { from: Date; to: Date }, timezone: string) =>
        sumStamps(creditNoteModel, window, timezone)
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
