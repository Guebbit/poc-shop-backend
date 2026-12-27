/**
 * @module
 * Invoice issuance, end to end: an order's `pending → paid` transition is the ONLY thing that ever
 * freezes an invoice — reached here through `orders`' own `markPaid` and the real `module.ts`
 * subscription, never by calling `issueInvoice` directly, so this also proves the event wiring.
 */

import { setupTestDb } from '@tests/setup-test-db';
import { freezeDate } from '@tests/clock';
import { setEnvironment } from '@tests/environment';
import { registerModules } from '@kernel/registry';
import { resetDomainEvents } from '@kernel/events';
import { settleOutboxNudges } from '@kernel/outbox';
import { OrderStatus } from '@types';
import usersModule from '@modules/users/module';
import productsModule from '@modules/products/module';
import inventoryModule from '@modules/inventory/module';
import ordersModule from '@modules/orders/module';
import invoicingModule from '@modules/invoicing/module';
import { yearInZone } from '@domain-primitives/time';
import { markPaid } from '@modules/orders/friends/payments';
import { orderService } from '@modules/orders';
import { asSuccess } from '@tests/response';
import { callerContextAs } from '@tests/callers';
import { createProduct } from '@modules/products/tests/factories';
import { createUser } from '@modules/users/tests/factories';
import { createOrder, timelineOf, toOrderItem } from '@modules/orders/tests/factories';
import { invoiceNumberCounterModel, invoicingSettingModel } from '../../model';
import { decryptInvoiceParty } from '../../pii';
import { invoicingRepository } from '../../repository';
import { invoicingService } from '../../services';
import { shopTimezone } from '@modules/shop';
import { waitForInvoice } from '../factories';
import {
    addExemptionReason,
    addRate,
    seedStartingRates,
    seedStartingRules
} from '@modules/tax-rules/tests/factories';
import { outboxEventModel } from '@kernel/outbox';
import { buyer, issueCreditNote, seedInvoicingSetting } from '@modules/invoicing/tests/factories';
import { paymentService } from '@modules/payments';

setupTestDb();
beforeEach(seedInvoicingSetting);
beforeEach(seedStartingRates);

beforeEach(() => {
    registerModules([usersModule, productsModule, inventoryModule, ordersModule, invoicingModule]);
});

afterEach(() => {
    resetDomainEvents();
    jest.restoreAllMocks();
});

describe('issuing an invoice off ORDER_STATUS_CHANGED', () => {
    it('freezes an invoice, numbered, the moment the order reaches paid', async () => {
        const user = await createUser();
        const product = await createProduct({ price: '19.90', taxClass: undefined });
        const order = await createOrder(user, [toOrderItem(product, 2)], {
            billingAddress: {
                fullName: 'Ada Lovelace',
                street: '1 Way',
                city: 'London',
                zip: 'W1A 1AA',
                country: 'GB'
            }
        });

        await markPaid(String(order._id), undefined, new Date());
        const invoice = await waitForInvoice(String(order._id));

        expect(invoice.number).toMatch(/^\d{4}-\d{6}$/);
        // Stored encrypted under the INVOICE's own id: the order's ciphertext was re-encrypted.
        expect(invoice.billingAddress?.fullName).not.toBe('Ada Lovelace');
        expect(decryptInvoiceParty(invoice.billingAddress!, 'invoice', invoice._id).fullName).toBe(
            'Ada Lovelace'
        );
        expect(invoice.lines).toHaveLength(1);
        expect(invoice.grandTotal).toBe('39.80');
    });

    it('invoices a walk-in order that has no account, with no buyer address', async () => {
        const product = await createProduct({ price: '10.00' });
        const placed = await orderService.create(
            undefined,
            'counter@example.com',
            [{ productId: String(product._id), quantity: 1 }],
            callerContextAs('admin')
        );
        const orderId = String(asSuccess(placed).data._id);

        await markPaid(orderId, undefined, new Date());
        const invoice = await waitForInvoice(orderId);

        expect(invoice.number).toMatch(/^\d{4}-\d{6}$/);
        expect(invoice.billingAddress).toBeUndefined();
    });

    it('bills the billing address, never the ship-to one', async () => {
        const user = await createUser();
        const product = await createProduct({ price: '10.00' });
        const order = await createOrder(user, [toOrderItem(product, 1)], {
            shippingAddress: {
                fullName: 'Grace Hopper',
                street: '2 Depot Rd',
                city: 'Leeds',
                zip: 'LS1 1AA',
                country: 'GB'
            },
            billingAddress: {
                fullName: 'Ada Lovelace',
                street: '1 Way',
                city: 'London',
                zip: 'W1A 1AA',
                country: 'GB'
            }
        });

        await markPaid(String(order._id), undefined, new Date());
        const invoice = await waitForInvoice(String(order._id));

        expect(decryptInvoiceParty(invoice.billingAddress!, 'invoice', invoice._id).fullName).toBe(
            'Ada Lovelace'
        );
    });

    it('carries no buyer address when the order recorded only a ship-to one', async () => {
        const user = await createUser();
        const product = await createProduct({ price: '10.00' });
        const order = await createOrder(user, [toOrderItem(product, 1)], {
            shippingAddress: {
                fullName: 'Grace Hopper',
                street: '2 Depot Rd',
                city: 'Leeds',
                zip: 'LS1 1AA',
                country: 'GB'
            }
        });

        await markPaid(String(order._id), undefined, new Date());
        const invoice = await waitForInvoice(String(order._id));

        expect(invoice.billingAddress).toBeUndefined();
    });

    /**
     * BR-CO-17: VAT is rounded once per rate, on the rate's whole taxable total. Three 0.10 lines
     * at the standard rate (22%) owe round(30 x 0.22/1.22) = 5 cents, where rounding each line
     * (round(1.80) = 2) and summing would bill 6.
     */
    it('freezes VAT rounded once per rate, not summed from per-line rounded amounts', async () => {
        const user = await createUser();
        const products = await Promise.all(
            [0.1, 0.1, 0.1].map((price) => createProduct({ price: price.toFixed(2) }))
        );
        const order = await createOrder(
            user,
            products.map((product) => toOrderItem(product, 1))
        );

        await markPaid(String(order._id), undefined, new Date());
        const invoice = await waitForInvoice(String(order._id));

        // Read field by field: a Mongoose array of subdocuments is not plain data, and `toEqual` trips on it.
        expect(invoice.taxSummary).toHaveLength(1);
        const [row] = invoice.taxSummary;
        expect([row.rate, row.netAmount, row.taxAmount, row.grossAmount]).toEqual([
            0.22,
            '0.25',
            '0.05',
            '0.30'
        ]);
        expect(invoice.taxTotal).toBe('0.05');
        expect(invoice.grandTotal).toBe('0.30');
    });

    /**
     * The category and the reason's key ride frozen onto the order line at checkout
     * (`orders/services/snapshot.ts`) and freeze again onto the invoice line here: the fields a
     * rendered PDF needs to tell a zero-rated line from an exempt one, neither of which `taxRate`
     * alone can say.
     */
    it('freezes the order line’s category and reason onto the invoice line', async () => {
        const user = await createUser();
        const zeroRated = await createProduct({
            price: '10.00',
            taxClass: 'zero',
            vatCategory: 'Z'
        });
        const exempt = await createProduct({
            price: '20.00',
            taxClass: 'zero',
            vatCategory: 'E',
            vatExemptionReason: 'art_10'
        });
        const order = await createOrder(user, [toOrderItem(zeroRated, 1), toOrderItem(exempt, 1)]);

        await markPaid(String(order._id), undefined, new Date());
        const invoice = await waitForInvoice(String(order._id));

        expect(invoice.lines.map((line) => [line.vatCategory, line.vatExemptionReason])).toEqual([
            ['Z', undefined],
            ['E', 'art_10']
        ]);
        expect(invoice.taxSummary.map((row) => row.category)).toEqual(['Z', 'E']);
    });

    /**
     * Every shipped item free: the shipping follows no line, so it is a service of its own at the
     * standard rate in force the day the money arrived, which the payment re-froze onto the order.
     */
    it('freezes the shipping VAT of a free-only order at the standard rate of the payment day', async () => {
        const user = await createUser();
        const sample = await createProduct({ price: '0.00' });
        const order = await createOrder(user, [toOrderItem(sample, 1)], {
            shippingCost: '5.00',
            standardTaxRate: 0.22
        });
        await addRate({ taxClass: 'standard', rate: 0.3 });

        await markPaid(String(order._id), undefined, new Date());
        const invoice = await waitForInvoice(String(order._id));

        expect(invoice.taxSummary).toHaveLength(1);
        const [row] = invoice.taxSummary;
        expect([row.rate, row.netAmount, row.taxAmount, row.grossAmount]).toEqual([
            0.3,
            '3.85',
            '1.15',
            '5.00'
        ]);
        expect(invoice.taxTotal).toBe('1.15');
        expect(invoice.shippingByRate).toHaveLength(1);
        const [shipping] = invoice.shippingByRate;
        expect([shipping.rate, shipping.taxAmount]).toEqual([0.3, '1.15']);
    });

    it('numbers two invoices in the same year one apart', async () => {
        const user = await createUser();
        const product = await createProduct({ price: '10.00' });
        const [orderA, orderB] = await Promise.all([
            createOrder(user, [toOrderItem(product, 1)]),
            createOrder(user, [toOrderItem(product, 1)])
        ]);

        await markPaid(String(orderA._id), undefined, new Date());
        await markPaid(String(orderB._id), undefined, new Date());
        const [invoiceA, invoiceB] = await Promise.all([
            waitForInvoice(String(orderA._id)),
            waitForInvoice(String(orderB._id))
        ]);

        const [yearA, seqA] = invoiceA.number.split('-', 2);
        const [yearB, seqB] = invoiceB.number.split('-', 2);
        expect(yearA).toBe(yearB);
        expect(Number(seqB) - Number(seqA)).toBe(1);
    });

    it('never issues a second invoice for the same order, and burns no number on the loser', async () => {
        const user = await createUser();
        const product = await createProduct({ price: '10.00' });
        const order = await createOrder(user, [toOrderItem(product, 1)], {
            status: OrderStatus.paid
        });
        const year = yearInZone(new Date(), shopTimezone());

        /**
         * Two callers racing the same fact — a redelivered event, or two settlements — both call
         * this; the unique index refuses the second insert and its transaction gives the number back.
         */
        const [first, second] = await Promise.all([
            invoicingService.issueInvoice(order),
            invoicingService.issueInvoice(order)
        ]);

        expect(first?.number).toBe(second?.number);
        expect(String(first?._id)).toBe(String(second?._id));
        const stored = await invoicingRepository.findInvoiceByOrderId(String(order._id));
        expect(stored?.number).toBe(first?.number);
        const counter = await invoiceNumberCounterModel.findById(year).lean().exec();
        expect(counter?.seq).toBe(1);
    });

    it('writes one `invoice_issued` row on the order timeline, whoever wins the race', async () => {
        const user = await createUser();
        const product = await createProduct({ price: '10.00' });
        const order = await createOrder(user, [toOrderItem(product, 1)], {
            status: OrderStatus.paid
        });

        const [first] = await Promise.all([
            invoicingService.issueInvoice(order),
            invoicingService.issueInvoice(order)
        ]);

        const rows = await timelineOf(String(order._id));
        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({
            type: 'invoice_issued',
            data: { invoiceId: String(first?._id), number: first?.number }
        });
    });

    it('answers the existing invoice when the order is invoiced again later', async () => {
        const user = await createUser();
        const product = await createProduct({ price: '10.00' });
        const order = await createOrder(user, [toOrderItem(product, 1)], {
            status: OrderStatus.paid
        });
        const year = yearInZone(new Date(), shopTimezone());

        const first = await invoicingService.issueInvoice(order);
        const again = await invoicingService.issueInvoice(order);

        expect(String(again?._id)).toBe(String(first?._id));
        const counter = await invoiceNumberCounterModel.findById(year).lean().exec();
        expect(counter?.seq).toBe(1);
    });

    it('gives the number back when the insert fails for any other reason', async () => {
        const user = await createUser();
        const product = await createProduct({ price: '10.00' });
        const order = await createOrder(user, [toOrderItem(product, 1)], {
            status: OrderStatus.paid
        });
        const year = yearInZone(new Date(), shopTimezone());
        const insert = jest
            .spyOn(invoicingRepository, 'insertInvoice')
            .mockRejectedValueOnce(new Error('disk full'));

        await expect(invoicingService.issueInvoice(order)).rejects.toThrow('disk full');
        insert.mockRestore();

        // The allocation shared the insert's transaction, so nothing was spent.
        expect(await invoiceNumberCounterModel.findById(year).lean().exec()).toBeNull();
        await expect(invoicingService.issueInvoice(order)).resolves.toMatchObject({
            number: `${year}-000001`
        });
    });

    it("numbers an invoice by the shop's calendar year, not UTC's", async () => {
        const user = await createUser();
        const product = await createProduct({ price: '10.00' });
        const order = await createOrder(user, [toOrderItem(product, 1)], {
            status: OrderStatus.paid
        });
        // 00:30 on 1 January in Rome is still 31 December in UTC.
        freezeDate(new Date('2026-12-31T23:30:00Z'));

        try {
            const invoice = await invoicingService.issueInvoice(order);

            expect(invoice?.number).toBe('2027-000001');
            expect(invoice?.issuedAt).toEqual(new Date('2026-12-31T23:30:00Z'));
        } finally {
            jest.useRealTimers();
        }
    });

    /**
     * The printed date reads in the zone frozen here, so a later config change cannot move a
     * legal document's day; a credit note reads like the invoice it corrects.
     */
    it('freezes the shop’s time zone at issue, and keeps it when the setting changes later', async () => {
        const user = await createUser();
        const product = await createProduct({ price: '10.00' });
        const order = await createOrder(user, [toOrderItem(product, 1)]);
        const issued = await invoicingService.issueInvoice(order);

        setEnvironment({ NODE_SHOP_TIMEZONE: 'Asia/Tokyo' });
        const stored = await invoicingRepository.findInvoiceByOrderId(String(order._id));

        expect(issued?.timezone).toBe('Europe/Rome');
        expect(stored?.timezone).toBe('Europe/Rome');
    });

    /**
     * The seller is a legal fact of the day of sale: a later rename or a new VAT number must not
     * reach a document that already exists.
     */
    it('freezes the seller as issued, without the shop’s email or phone, and keeps it when the settings change', async () => {
        setEnvironment({ NODE_LEGAL_VAT_NUMBER: 'IT12345678901' });
        const user = await createUser();
        const product = await createProduct({ price: '10.00' });
        const order = await createOrder(user, [toOrderItem(product, 1)]);
        await invoicingService.issueInvoice(order);

        setEnvironment({
            NODE_LEGAL_NAME: 'Renamed Holding Srl',
            NODE_LEGAL_VAT_NUMBER: 'IT99999999999'
        });
        const stored = await invoicingRepository.findInvoiceByOrderId(String(order._id));

        // `toObject`: a stored subdocument is a Mongoose object, which `toEqual` cannot walk.
        expect(stored?.toObject().seller).toEqual({
            legalName: 'Guebbit Demo Shop Srl',
            vatNumber: 'IT12345678901',
            street: 'Via Roma 1',
            city: 'Milano',
            zip: '20100',
            country: 'IT'
        });
    });

    it('issues nothing for an order with no lines', async () => {
        const user = await createUser();
        const order = await createOrder(user, []);

        await markPaid(String(order._id), undefined, new Date());
        await settleOutboxNudges();

        await expect(
            invoicingRepository.findInvoiceByOrderId(String(order._id))
        ).resolves.toBeNull();
    });
});

/** A settings entry newer than the one the test started with, so it is the one in force. */
const replaceSetting = (overrides: Parameters<typeof seedInvoicingSetting>[0]) =>
    seedInvoicingSetting({ ...overrides, createdAt: new Date(Date.now() + 60_000) });

/** The outbox rows of one event name, oldest first. */
const eventsNamed = (name: string) => outboxEventModel.find({ name }).sort({ _id: 1 }).lean();

/** An order of one exempt line (Natura N4 by default) at `price`, billed to `country`, then paid. */
const paidExempt = async (price: string, country = 'IT', reason = 'art_10') => {
    const user = await buyer();
    const exempt = await createProduct({
        price,
        taxClass: 'zero',
        vatCategory: 'E',
        vatExemptionReason: reason
    });
    const order = await createOrder(user, [toOrderItem(exempt, 1)], {
        billingAddress: { fullName: 'Ada', street: '1 Way', city: 'Town', zip: '10000', country }
    });
    await markPaid(String(order._id), undefined, new Date());
    return waitForInvoice(String(order._id));
};

/** The document a paid order gets, by what the buyer asked and carried. */
const invoiceWhen = async (invoiceRequested: boolean, vatNumber?: string) => {
    const user = await buyer();
    const product = await createProduct({ price: '10.00' });
    const order = await createOrder(user, [toOrderItem(product, 1)], {
        invoiceRequested,
        billingAddress: {
            fullName: 'Rossi Srl',
            street: 'Via Roma 1',
            city: 'Milano',
            zip: '20100',
            country: 'IT',
            ...(vatNumber ? { vatNumber } : {})
        }
    });
    await markPaid(String(order._id), undefined, new Date());
    return waitForInvoice(String(order._id));
};

/** The kind of that document. */
const kindWhen = (invoiceRequested: boolean, vatNumber?: string) =>
    invoiceWhen(invoiceRequested, vatNumber).then((document) => document.kind);

describe('issuing an invoice — what the document is', () => {
    it('is an invoice under `always`, whatever the buyer asked', async () => {
        expect(await kindWhen(false)).toBe('invoice');
    });

    it('is a sale record under `on_request` without the box, an invoice with it', async () => {
        await replaceSetting({ consumerInvoicePolicy: 'on_request' });

        expect(await kindWhen(false)).toBe('sale_record');
        expect(await kindWhen(true)).toBe('invoice');
    });

    it('is an invoice for a buyer with a VAT number even under `never`, a sale record otherwise', async () => {
        await replaceSetting({ consumerInvoicePolicy: 'never' });

        expect(await kindWhen(false)).toBe('sale_record');
        // A consumer who asks still gets one, and a buyer with a VAT number always does.
        expect(await kindWhen(true)).toBe('invoice');
        expect(await kindWhen(false, 'IT01234567890')).toBe('invoice');
    });

    it('is a sale record when no settings entry exists, and a sale record has no transmission', async () => {
        await invoicingSettingModel.deleteMany({});

        const record = await invoiceWhen(false);

        expect(record.kind).toBe('sale_record');
        expect(record.transmission).toBeUndefined();
    });

    it('numbers sale records in a series of their own', async () => {
        await replaceSetting({ consumerInvoicePolicy: 'on_request' });

        const first = await invoiceWhen(false);
        const invoice = await invoiceWhen(true);
        const second = await invoiceWhen(false);

        expect([first.number, second.number]).toEqual(
            expect.arrayContaining([
                expect.stringMatching(/-000001$/),
                expect.stringMatching(/-000002$/)
            ])
        );
        // The invoice series did not move for the records.
        expect(invoice.number).toMatch(/-000001$/);
    });

    it('dates the document, and its number’s year, from the day the money arrived', async () => {
        const user = await buyer();
        const product = await createProduct({ price: '10.00' });
        const order = await createOrder(user, [toOrderItem(product, 1)]);
        jest.spyOn(paymentService, 'settledReceiptOf').mockResolvedValue({
            receivedAt: new Date('2025-12-31T10:00:00Z')
        });

        await markPaid(String(order._id), undefined, new Date());
        const invoice = await waitForInvoice(String(order._id));

        expect(invoice.number).toMatch(/^2025-/);
        expect(invoice.issuedAt).toEqual(new Date('2025-12-31T10:00:00Z'));
    });
});

describe('issuing an invoice — the stamp duty', () => {
    beforeEach(seedStartingRules);

    it('stamps a VAT-free amount over the threshold, by its Natura code', async () => {
        const invoice = await paidExempt('100.00');

        expect(invoice.stampDuty?.amount).toBe('2.00');
    });

    it('stamps nothing under the threshold, and counts only the VAT-free part of a mixed invoice', async () => {
        const small = await paidExempt('10.00');

        const user = await buyer();
        const taxed = await createProduct({ price: '200.00' });
        const exempt = await createProduct({
            price: '10.00',
            taxClass: 'zero',
            vatCategory: 'E',
            vatExemptionReason: 'art_10'
        });
        const mixed = await createOrder(user, [toOrderItem(taxed, 1), toOrderItem(exempt, 1)]);
        await markPaid(String(mixed._id), undefined, new Date());
        const mixedInvoice = await waitForInvoice(String(mixed._id));

        expect(small.stampDuty).toBeUndefined();
        expect(mixedInvoice.stampDuty).toBeUndefined();
    });

    it('writes `stamp_outside_sdi` for a stamped invoice to a buyer outside Italy under the pdf provider, in the issue’s transaction', async () => {
        const abroad = await paidExempt('100.00', 'DE');
        const home = await paidExempt('100.00', 'IT');

        const rows = await eventsNamed('invoicing.stamp_outside_sdi');

        expect(rows).toHaveLength(1);
        expect(rows[0].payload).toMatchObject({
            documentId: String(abroad._id),
            documentKind: 'invoice'
        });
        expect(home.stampDuty).toBeDefined();
    });

    it('writes no `stamp_outside_sdi` for an unstamped invoice abroad', async () => {
        await paidExempt('10.00', 'DE');

        expect(await eventsNamed('invoicing.stamp_outside_sdi')).toHaveLength(0);
    });

    it('never stamps a line whose reason prints N3.1 or N3.2, however large', async () => {
        await addExemptionReason({ key: 'export_n31', naturaCode: 'N3.1' });
        await addExemptionReason({ key: 'export_n32', naturaCode: 'N3.2' });

        const first = await paidExempt('500.00', 'IT', 'export_n31');
        const second = await paidExempt('500.00', 'IT', 'export_n32');

        expect(first.stampDuty).toBeUndefined();
        expect(second.stampDuty).toBeUndefined();
    });

    it('writes no `stamp_outside_sdi` for a sale record, which carries no stamp', async () => {
        await replaceSetting({ consumerInvoicePolicy: 'never' });

        const record = await paidExempt('100.00', 'DE');

        expect(record.kind).toBe('sale_record');
        expect(record.stampDuty).toBeUndefined();
        expect(await eventsNamed('invoicing.stamp_outside_sdi')).toHaveLength(0);
    });

    it('writes no `stamp_outside_sdi` when the provider sends through SdI', async () => {
        setEnvironment({ NODE_EINVOICING_PROVIDER: 'fake' });

        const abroad = await paidExempt('100.00', 'DE');

        expect(abroad.stampDuty?.amount).toBe('2.00');
        expect(await eventsNamed('invoicing.stamp_outside_sdi')).toHaveLength(0);
    });
});

describe('issuing an invoice — the stamp rule is the country’s', () => {
    it('stamps nothing when the country has no rules stored', async () => {
        const invoice = await paidExempt('100.00');

        expect(invoice.stampDuty).toBeUndefined();
    });
});

/** One digital line of `price`, billed to `country`, paid. */
const paidDigital = async (price: string, country: string, vatNumber?: string) => {
    const user = await buyer();
    const product = await createProduct({ price, requiresShipping: false });
    const order = await createOrder(user, [toOrderItem(product, 1)], {
        billingAddress: {
            fullName: 'Hans',
            street: '1 Str',
            city: 'Berlin',
            zip: '10115',
            country,
            ...(vatNumber ? { vatNumber } : {})
        }
    });
    await markPaid(String(order._id), undefined, new Date());
    return waitForInvoice(String(order._id));
};

describe('issuing an invoice — digital sales to another EU country', () => {
    it('freezes the digital sale of an EU consumer, and not that of a VAT-number buyer or a domestic one', async () => {
        const eu = await paidDigital('122.00', 'DE');
        const business = await paidDigital('122.00', 'DE', 'DE123456789');
        const home = await paidDigital('122.00', 'IT');

        expect(eu.digitalSale).toMatchObject({ country: 'DE', net: '100.00' });
        expect(business.digitalSale).toBeUndefined();
        expect(home.digitalSale).toBeUndefined();
    });

    it('counts sale records, takes credit notes off, and keeps this year apart from last', async () => {
        await replaceSetting({ consumerInvoicePolicy: 'never' });
        const record = await paidDigital('122.00', 'DE');
        expect(record.kind).toBe('sale_record');
        await replaceSetting({ consumerInvoicePolicy: 'always' });
        const invoice = await paidDigital('61.00', 'DE');
        jest.spyOn(paymentService, 'settledReceiptOf').mockResolvedValue({
            receivedAt: new Date(`${String(new Date().getFullYear() - 1)}-06-10T10:00:00Z`)
        });
        await paidDigital('244.00', 'DE');
        jest.restoreAllMocks();

        const counted = await invoicingService.digitalSalesCount();

        expect(counted).toEqual({ thisYear: '150.00', lastYear: '200.00' });

        await issueCreditNote({
            orderId: String(invoice.orderId),
            refundId: 'refund-digital',
            paymentId: 'payment-d',
            amount: '61.00',
            full: true
        });

        const afterwards = await invoicingService.digitalSalesCount();
        expect(afterwards.thisYear).toBe('100.00');
    });

    it('counts goods shipped to another country for nothing', async () => {
        const user = await buyer();
        const product = await createProduct({ price: '122.00' });
        const order = await createOrder(user, [toOrderItem(product, 1)], {
            billingAddress: { fullName: 'Hans', street: '1', city: 'B', zip: '1', country: 'DE' }
        });
        await markPaid(String(order._id), undefined, new Date());

        const invoice = await waitForInvoice(String(order._id));
        expect(invoice.digitalSale).toBeUndefined();
    });

    it('warns once the count reaches 90 % of the stop mark, also after the mark is lowered, and not below', async () => {
        await replaceSetting({ stopMark: '1000.00' });

        await paidDigital('610.00', 'DE');
        expect(await eventsNamed('invoicing.digital_cross_border_near_pause')).toHaveLength(0);

        await replaceSetting({ stopMark: '650.00' });
        await paidDigital('122.00', 'DE');

        const rows = await eventsNamed('invoicing.digital_cross_border_near_pause');
        expect(rows).toHaveLength(1);
        expect(rows[0].payload).toMatchObject({
            count: '600.00',
            stopMark: '650.00',
            currency: 'EUR'
        });
    });

    it('sends the near-pause warning out with the pass that ran the listener', async () => {
        await replaceSetting({ stopMark: '100.00' });

        await paidDigital('122.00', 'DE');
        await settleOutboxNudges();

        const rows = await eventsNamed('invoicing.digital_cross_border_near_pause');
        expect(rows.map((row) => row.status)).toEqual(['published']);
    });
});
