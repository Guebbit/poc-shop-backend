/**
 * @module
 * Freezing an order into its invoice — the one write this module makes off `ORDER_STATUS_CHANGED`
 * (`to: 'paid'`), through `module.ts`'s own listener. Idempotent by construction: a redelivered
 * event, or two settlements racing the same order (see `orders/services/status.ts#markPaid`'s own
 * docblock), both attempt this. The number is allocated and the invoice inserted in one
 * transaction, so the loser's duplicate-key error aborts it — the number goes back — and the
 * loser reads the winner's row instead of doubling the document.
 *
 * @see docs/modules/invoicing.md#issuing-a-document
 */

import { Types, type ClientSession } from 'mongoose';
import { withTransaction } from '@infrastructure/runtime/database';
import { orderService, orderTaxBreakdown, orderTotal } from '@modules/orders';
import { paymentService } from '@modules/payments';
import type { OrderDocument } from '@modules/orders';
import { invoicingRepository } from '../repository';
import { encryptInvoiceParty } from '../pii';
import { allocateInvoiceNumber, allocateSaleRecordNumber, readWinner } from './numbering';
import { currentSetting } from './settings';
import {
    announceNearPause,
    announceStampOutsideSdi,
    digitalSaleOf,
    frozenStamp,
    initialTransmission
} from './document-terms';
import { documentKindFor } from '../domain';
import type { OrderBillingAddress } from '@types';
import type {
    InvoiceDocument,
    InvoiceKind,
    InvoiceLine,
    InvoiceParty,
    InvoiceSeller
} from '../model';
import type { DocumentFigures } from './figures';
import { shopTimezone } from '@modules/shop';
import { operatorIdentity } from '@modules/site';

/**
 * The seller's own identity, frozen fresh at every issue — never re-read once an invoice exists.
 * Everything but the VAT number is required at boot, so only that one can be absent.
 */
export const frozenSeller = (): InvoiceSeller => {
    const { legalName, vatNumber, street, city, zip, country } = operatorIdentity();
    return { legalName, ...(vatNumber ? { vatNumber } : {}), street, city, zip, country };
};

/**
 * The order's billing address as the invoice's buyer block: the five postal fields and, when the
 * buyer gave them, a VAT number, a tax code and a network address. No phone — an invoice carries
 * none (data minimisation).
 *
 * @param address - the order's decrypted billing address
 */
export const buyerOf = (address: OrderBillingAddress): InvoiceParty => ({
    fullName: address.fullName,
    street: address.street,
    city: address.city,
    zip: address.zip,
    country: address.country,
    ...(address.vatNumber === undefined ? {} : { vatNumber: address.vatNumber }),
    ...(address.taxCode === undefined ? {} : { taxCode: address.taxCode }),
    ...(address.networkAddress === undefined ? {} : { networkAddress: address.networkAddress })
});

/**
 * One order line, frozen onto the invoice — title, quantity, the frozen unit price, VAT rate and
 * category, and the exemption reason as the order froze it. The net/tax/gross split is NOT stored
 * per line: `./line-figures.ts` re-derives it from these same fields, so there is no second place
 * for it to drift. Every VAT field is copied from the order line, never read again from today's
 * rules: the order froze them at checkout and re-froze them on the day the money arrived.
 */
const frozenLines = (order: OrderDocument): InvoiceLine[] =>
    order.items.map(({ product, quantity }) => ({
        productId: product._id,
        title: product.title,
        quantity,
        unitPrice: product.price,
        taxRate: product.taxRate,
        ...(product.vatCategory === undefined ? {} : { vatCategory: product.vatCategory }),
        ...(product.vatExemptionReason === undefined
            ? {}
            : { vatExemptionReason: product.vatExemptionReason }),
        ...(product.vatexCode === undefined ? {} : { vatexCode: product.vatexCode }),
        ...(product.exemptionText === undefined ? {} : { exemptionText: product.exemptionText }),
        ...(product.naturaCode === undefined ? {} : { naturaCode: product.naturaCode }),
        ...(product.legalReference === undefined ? {} : { legalReference: product.legalReference }),
        ...(product.requiresShipping === undefined
            ? {}
            : { requiresShipping: product.requiresShipping })
    }));

/** Everything one issue decided before its transaction opens, so a driver retry reuses it. */
interface Issue {
    order: OrderDocument;
    _id: Types.ObjectId;
    kind: InvoiceKind;
    buyer: InvoiceParty | undefined;
    figures: DocumentFigures;
    issuedAt: Date;
    setting: Awaited<ReturnType<typeof currentSetting>>;
    digitalSale: ReturnType<typeof digitalSaleOf>;
    stampDuty: { amount: string } | undefined;
}

/**
 * The unit of work: number the document, insert it, leave the order's timeline row and tell staff
 * what they need to know, all in one transaction. A lost race aborts it and gives the number back.
 *
 * @param issue - what was decided before the transaction
 * @param session - the issuing transaction
 */
const insertWithin = async (issue: Issue, session: ClientSession): Promise<InvoiceDocument> => {
    const { order, _id, kind, buyer, figures, issuedAt, setting } = issue;
    const orderId = String(order._id);
    const number =
        kind === 'invoice'
            ? await allocateInvoiceNumber(issuedAt, session)
            : await allocateSaleRecordNumber(issuedAt, session);

    const invoice = await invoicingRepository.insertInvoice(
        {
            _id,
            kind,
            orderId: order._id,
            number,
            issuedAt,
            timezone: shopTimezone(),
            currency: order.currency,
            locale: order.items[0].locale,
            orderNumber: order.orderNumber,
            ...(buyer ? { billingAddress: encryptInvoiceParty(buyer, 'invoice', _id) } : {}),
            seller: frozenSeller(),
            ...figures,
            ...(setting?.pdfTitle === undefined ? {} : { pdfTitle: setting.pdfTitle }),
            ...(setting?.pdfNotice === undefined ? {} : { pdfNotice: setting.pdfNotice }),
            ...(issue.stampDuty ? { stampDuty: issue.stampDuty } : {}),
            ...(issue.digitalSale ? { digitalSale: issue.digitalSale } : {}),
            // A sale record is never sent.
            ...(kind === 'invoice' ? { transmission: initialTransmission() } : {})
        },
        session
    );
    // The order's timeline row commits with the invoice; the race's loser aborts both.
    await orderService.appendTimeline(
        orderId,
        { type: 'invoice_issued', data: { invoiceId: String(_id), number } },
        session
    );
    await announceNearPause(orderId, issuedAt, issue.digitalSale, setting?.stopMark, session);
    if (kind === 'invoice')
        await announceStampOutsideSdi(
            { orderId, id: String(_id), number, kind: 'invoice', stampDuty: issue.stampDuty },
            buyer?.country,
            session
        );
    return invoice;
};

/**
 * Freezes and numbers one order's invoice — or its sale record — the whole job `module.ts`'s
 * `ORDER_STATUS_CHANGED` listener delegates here. Reads the order's OWN frozen `billingAddress` as
 * the Art. 226 buyer address, never the ship-to address by assumption: a digital-only order has no
 * ship-to at all. The render locale is the order's own frozen locale (`items[0].locale`).
 *
 * The date is the day the money arrived (the payment's `receivedAt`), so a transfer received on 31
 * December and recorded on 2 January is a 31 December document; the number's year follows it.
 *
 * What it is: a numbered invoice (sent to the network) when the shop's policy says always, when the
 * buyer asked or when they gave a VAT number; otherwise a non-fiscal sale record with its own
 * numbering. In the same transaction as the number: the stamp duty, the digital sale the document
 * counts as, and the warnings staff are told of (digital sales near the stop mark, a stamp that
 * will not go through SdI).
 *
 * @param order - the order that just moved to `paid`, as `orderService.getById` hands it back
 * @returns the document for this order — freshly issued, or the one that already existed when a
 *   racing writer got here first; `undefined` only for an order with no lines to invoice at all
 */
export const issueInvoice = async (order: OrderDocument): Promise<InvoiceDocument | undefined> => {
    if (order.items.length === 0) return undefined;

    const { currency } = order;
    const breakdown = orderTaxBreakdown({
        items: order.items,
        shippingCost: order.shippingCost,
        standardRate: order.standardTaxRate,
        currency
    });
    // The order stores its address under ITS id; the invoice re-encrypts it under its own.
    const billingAddress = orderService.billingAddressOf(order);
    const buyer = billingAddress ? buyerOf(billingAddress) : undefined;
    const lines = frozenLines(order);

    const [receipt, setting] = await Promise.all([
        paymentService.settledReceiptOf(String(order._id)),
        currentSetting()
    ]);
    // One instant for the number's year and the stored date; fixed here so a retry keeps it.
    const issuedAt = receipt?.receivedAt ?? new Date();
    const kind = documentKindFor(
        setting?.consumerInvoicePolicy ?? 'never',
        order.invoiceRequested === true,
        buyer?.vatNumber !== undefined
    );
    const figures: DocumentFigures = {
        lines,
        ...(order.shippingCost === undefined ? {} : { shippingCost: order.shippingCost }),
        netTotal: breakdown.netTotal,
        taxTotal: breakdown.taxTotal,
        shippingNetAmount: breakdown.shippingNetAmount,
        shippingTaxAmount: breakdown.shippingTaxAmount,
        taxSummary: breakdown.taxSummary,
        shippingByRate: breakdown.shippingByRate,
        /**
         * The exact function `orders/model.ts#applyOrderTotals` and the placed-order email both
         * quote — never a hand-composed sum, so this can never drift from what the order itself
         * says it charged.
         */
        grandTotal: orderTotal(order)
    };
    const digitalSale = digitalSaleOf({ ...figures, currency }, buyer);
    const stampDuty = kind === 'invoice' ? await frozenStamp(lines, issuedAt, currency) : undefined;

    const issue: Issue = {
        order,
        // The document's _id is minted before the transaction: the driver may re-run it, and a retry
        // must reuse the id.
        _id: new Types.ObjectId(),
        kind,
        buyer,
        figures,
        issuedAt,
        setting,
        digitalSale,
        stampDuty
    };
    return withTransaction((session) => insertWithin(issue, session)).catch(
        readWinner(() => findInvoiceForOrder(String(order._id)))
    );
};

/**
 * The LIVE invoice for one order, or `null` if it has none yet — `GET /orders/{id}/invoice`'s own
 * existence check, and `services/issue-credit-note.ts`'s read of what a credit note corrects. The
 * service's own door onto {@link invoicingRepository}'s read, so neither caller reaches the
 * repository directly.
 * @param orderId - the order to look up
 */
export const findInvoiceForOrder = (orderId: string): Promise<InvoiceDocument | null> =>
    invoicingRepository.findInvoiceByOrderId(orderId);
