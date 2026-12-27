/**
 * @module
 * Credit-note issuance, end to end: a refund settling on a `succeeded` payment is the ONLY thing
 * that ever freezes a credit note — reached here through `payments`' real `refundForOrder` and the
 * real `module.ts` subscription to `PAYMENT_REFUNDED`, never by calling `issueCreditNote` directly.
 */

import { setupTestDb } from '@tests/setup-test-db';
import { freezeDate } from '@tests/clock';
import { registerModules } from '@kernel/registry';
import { resetDomainEvents } from '@kernel/events';
import usersModule from '@modules/users/module';
import productsModule from '@modules/products/module';
import inventoryModule from '@modules/inventory/module';
import ordersModule from '@modules/orders/module';
import paymentsModule from '@modules/payments/module';
import invoicingModule from '@modules/invoicing/module';
import { yearInZone } from '@domain-primitives/time';
import { paymentService } from '@modules/payments';
import { refundForOrder, refundOrderPayment } from '@modules/payments/tests/factories';
import { markPaid } from '@modules/orders/friends/payments';
import { createProduct } from '@modules/products/tests/factories';
import { outboxEventModel } from '@kernel/outbox';
import { seedStartingRates, seedStartingRules } from '@modules/tax-rules/tests/factories';
import { createUser } from '@modules/users/tests/factories';
import { createOrder, timelineOf, toOrderItem } from '@modules/orders/tests/factories';
import { asCustomer, asAdmin, testCallerContext, callerContextAs } from '@tests/callers';
import { eventually } from '@tests/eventually';
import { setEnvironment } from '@tests/environment';
import { creditNoteNumberCounterModel, invoicingSettingModel } from '../../model';
import { decryptInvoiceParty } from '../../pii';
import { invoicingRepository } from '../../repository';
import { shopTimezone } from '@modules/shop';
import { OrderStatus } from '@types';
import { waitForInvoice, buyer } from '../factories';
import { issueCreditNote } from '../../services/issue-credit-note';
import { seedInvoicingSetting } from '@modules/invoicing/tests/factories';

/** The fake PSP's "always succeeds" reference (`scenarios/support/doubles/payments/fake.ts`). */
const FAKE_SUCCESS_METHOD = 'pm_card_visa';

setupTestDb();
beforeEach(seedInvoicingSetting);

beforeEach(() => {
    registerModules([
        usersModule,
        productsModule,
        inventoryModule,
        ordersModule,
        paymentsModule,
        invoicingModule
    ]);
});

afterEach(() => resetDomainEvents());

/** A customer who paid 25.00 and whose invoice has been frozen. */
const paidAndInvoiced = async (overrides: Parameters<typeof createOrder>[2] = {}) => {
    const user = await createUser();
    const product = await createProduct({ price: '25.00' });
    const order = await createOrder(user, [toOrderItem(product, 1)], overrides);
    const orderId = String(order._id);
    const intent = await paymentService.createIntent(orderId, asCustomer(user.id));
    if (!intent.success) throw new Error('intent refused');
    await paymentService.confirmPayment(
        intent.data.id,
        FAKE_SUCCESS_METHOD,
        asCustomer(user.id),
        testCallerContext
    );
    const invoice = await waitForInvoice(orderId);
    return { orderId, invoice };
};

/** The order's credit notes, once it has `count` of them. */
const waitForNotes = async (orderId: string, count: number) => {
    await eventually(() =>
        invoicingRepository.findCreditNotesByOrderId(orderId).then((notes) => notes.length >= count)
    );
    return invoicingRepository.findCreditNotesByOrderId(orderId);
};

describe('issuing a credit note off PAYMENT_REFUNDED', () => {
    it('freezes a credit note, numbered in its own series, once the refund lands', async () => {
        const user = await createUser();
        const product = await createProduct({ price: '25.00' });
        const order = await createOrder(user, [toOrderItem(product, 1)]);

        const intent = await paymentService.createIntent(String(order._id), asCustomer(user.id));
        if (!intent.success) throw new Error('intent refused');
        await paymentService.confirmPayment(
            intent.data.id,
            FAKE_SUCCESS_METHOD,
            asCustomer(user.id),
            testCallerContext
        );
        const invoice = await waitForInvoice(String(order._id));

        await refundForOrder(String(order._id));
        const [creditNote] = await waitForNotes(String(order._id), 1);

        /**
         * Both series independently start their own year at 1 — the SAME printed number on two
         * different documents is expected, not a collision; only `invoiceId`/`invoiceNumber`
         * below prove the two rows are actually linked.
         */
        expect(creditNote.number).toMatch(/^\d{4}-\d{6}$/);
        expect(creditNote.invoiceId.toString()).toBe(invoice._id.toString());
        expect(creditNote.invoiceNumber).toBe(invoice.number);
        expect(creditNote.grandTotal).toBe(invoice.grandTotal);
    });

    it("re-encrypts the buyer address under the credit note's own id", async () => {
        const { orderId, invoice } = await paidAndInvoiced({
            billingAddress: {
                fullName: 'Ada Lovelace',
                street: '1 Accounts Office Way',
                city: 'Leeds',
                zip: 'LS1',
                country: 'GB'
            }
        });

        await refundOrderPayment(orderId, asAdmin(), callerContextAs('admin'));
        const [note] = await waitForNotes(orderId, 1);

        expect(note.billingAddress?.fullName).not.toBe('Ada Lovelace');
        expect(note.billingAddress?.fullName).not.toBe(invoice.billingAddress?.fullName);
        expect(decryptInvoiceParty(note.billingAddress!, 'credit-note', note._id)).toMatchObject({
            fullName: 'Ada Lovelace',
            city: 'Leeds'
        });
    });

    it('mirrors the invoice for a full refund', async () => {
        const { orderId, invoice } = await paidAndInvoiced();

        await refundOrderPayment(orderId, asAdmin(), callerContextAs('admin'));
        const notes = await waitForNotes(orderId, 1);

        expect(notes[0].lines).toHaveLength(invoice.lines.length);
        expect(notes[0].grandTotal).toBe(invoice.grandTotal);
        expect(notes[0].netTotal).toBe(invoice.netTotal);
        expect(notes[0].taxTotal).toBe(invoice.taxTotal);
    });

    it('issues one credit note per partial refund, each for its own amount', async () => {
        const { orderId, invoice } = await paidAndInvoiced();

        await refundOrderPayment(orderId, asAdmin(), callerContextAs('admin'), {
            amount: '20.00'
        });
        await refundOrderPayment(orderId, asAdmin(), callerContextAs('admin'), {
            amount: '5.00'
        });
        const notes = await waitForNotes(orderId, 2);

        expect(notes.map((note) => note.grandTotal)).toEqual(['20.00', '5.00']);
        expect(notes[0].number).not.toBe(notes[1].number);
        expect(notes[0].refundId).not.toBe(notes[1].refundId);
        for (const note of notes) {
            expect(note.invoiceNumber).toBe(invoice.number);
            // Reconciled: net + VAT is the credit note's own gross, to the cent.
            expect(Math.round((Number(note.netTotal) + Number(note.taxTotal)) * 100)).toBe(
                Math.round(Number(note.grandTotal) * 100)
            );
        }
    });

    it('is idempotent on the refund — a redelivered event issues nothing twice', async () => {
        const { orderId } = await paidAndInvoiced();
        await refundOrderPayment(orderId, asAdmin(), callerContextAs('admin'), {
            amount: '20.00'
        });
        const [note] = await waitForNotes(orderId, 1);

        const again = await issueCreditNote({
            orderId,
            refundId: String(note.refundId),
            paymentId: 'payment-1',
            amount: '20.00',
            full: false
        });

        expect(String(again?._id)).toBe(String(note._id));
        expect(await invoicingRepository.findCreditNotesByOrderId(orderId)).toHaveLength(1);
    });

    it("numbers a credit note by the shop's calendar year, not UTC's", async () => {
        const { orderId } = await paidAndInvoiced();
        // 00:30 on 1 January in Rome is still 31 December in UTC.
        freezeDate(new Date('2026-12-31T23:30:00Z'));

        try {
            const note = await issueCreditNote({
                orderId,
                refundId: 'refund-new-year',
                paymentId: 'payment-1',
                amount: '5.00',
                full: false
            });

            expect(note?.number).toBe('2027-000001');
        } finally {
            jest.useRealTimers();
        }
    });

    /**
     * A credit note mirrors the invoice it corrects (Italy: AdE 427/2023; VAT Directive Art. 226(3)),
     * so the seller is the one the sale was made under, not whoever the settings say today.
     */
    it('carries the invoice’s seller when the shop changed its details in between', async () => {
        const { orderId, invoice } = await paidAndInvoiced();

        setEnvironment({
            NODE_LEGAL_NAME: 'Renamed Holding Srl',
            NODE_LEGAL_VAT_NUMBER: 'IT99999999999'
        });
        const note = await issueCreditNote({
            orderId,
            refundId: 'refund-after-rename',
            paymentId: 'payment-1',
            amount: '5.00',
            full: false
        });

        // `toObject`: a stored subdocument is a Mongoose object, which `toEqual` cannot walk.
        expect(note?.toObject().seller).toEqual(invoice.toObject().seller);
        expect(note?.seller.legalName).toBe('Guebbit Demo Shop Srl');
    });

    it('burns no number when two writers race to credit one refund', async () => {
        const { orderId } = await paidAndInvoiced();
        const year = yearInZone(new Date(), shopTimezone());
        const input = {
            orderId,
            refundId: 'refund-race',
            paymentId: 'payment-1',
            amount: '5.00',
            full: false
        };

        const [first, second] = await Promise.all([issueCreditNote(input), issueCreditNote(input)]);

        // One document, one number: the loser's allocation rolled back with its aborted insert.
        expect(String(first?._id)).toBe(String(second?._id));
        const notes = await invoicingRepository.findCreditNotesByOrderId(orderId);
        expect(notes.filter((note) => note.refundId === 'refund-race')).toHaveLength(1);
        // The timeline row commits with the note, so the loser's row aborted with its insert.
        const issued = await timelineOf(orderId, 'credit_note_issued');
        expect(
            issued.filter(({ data }) => 'refundId' in data && data.refundId === 'refund-race')
        ).toHaveLength(1);
        const counter = await creditNoteNumberCounterModel.findById(year).lean().exec();
        expect(counter?.seq).toBe(notes.length);
    });

    it('gives the number back when the insert fails for any other reason', async () => {
        const { orderId } = await paidAndInvoiced();
        const year = yearInZone(new Date(), shopTimezone());
        const insert = jest
            .spyOn(invoicingRepository, 'insertCreditNote')
            .mockRejectedValueOnce(new Error('disk full'));

        await expect(
            issueCreditNote({
                orderId,
                refundId: 'refund-fail',
                paymentId: 'payment-1',
                amount: '5.00',
                full: false
            })
        ).rejects.toThrow('disk full');
        insert.mockRestore();

        expect(await creditNoteNumberCounterModel.findById(year).lean().exec()).toBeNull();
    });

    /**
     * Money that never paid for a sale has no invoice, so no document (VAT Directive Art. 2(1)(a), 65):
     * a note would reference nothing, and would burn a number in a gap-free series. A dead invoice
     * event is the other case, covered by `credit-note-catch-up.test.ts`.
     */
    it('issues nothing, and burns no number, when an order has no invoice to reverse', async () => {
        const user = await createUser();
        const product = await createProduct({ price: '25.00' });
        const order = await createOrder(user, [toOrderItem(product, 1)], {
            status: OrderStatus.paid
        });
        const orderId = String(order._id);
        const year = yearInZone(new Date(), shopTimezone());

        const note = await issueCreditNote({
            orderId,
            refundId: 'refund-uninvoiced',
            paymentId: 'payment-1',
            amount: '25.00',
            full: true
        });

        expect(note).toBeUndefined();
        await expect(invoicingRepository.findCreditNotesByOrderId(orderId)).resolves.toEqual([]);
        expect(await creditNoteNumberCounterModel.findById(year).lean().exec()).toBeNull();
    });
});

/** The `invoicing.credit_note_short` payloads written so far. */
const shortEvents = () =>
    outboxEventModel
        .find({ name: 'invoicing.credit_note_short' })
        .sort({ _id: 1 })
        .lean()
        .then((rows) => rows.map(({ payload }) => payload));

/** A paid and invoiced order of `lines` (product, quantity) at the product's own price. */
const invoicedLines = async (
    lines: { price: string; quantity: number; taxClass?: 'standard' | 'reduced' }[],
    extras: Parameters<typeof createOrder>[2] = {}
) => {
    const user = await buyer();
    const products = await Promise.all(
        lines.map(({ price, taxClass }) =>
            createProduct({ price, ...(taxClass ? { taxClass } : {}) })
        )
    );
    const order = await createOrder(
        user,
        products.map((product, index) => toOrderItem(product, lines[index].quantity)),
        extras
    );
    const orderId = String(order._id);
    await markPaid(orderId, undefined, new Date());
    const invoice = await waitForInvoice(orderId);
    return { orderId, invoice, productIds: products.map((product) => String(product._id)) };
};

/** Issue a credit note on the order, with the given fields over the defaults. */
const credit = (orderId: string, over: Partial<Parameters<typeof issueCreditNote>[0]>) =>
    issueCreditNote({
        orderId,
        refundId: `refund-${String(Math.random())}`,
        paymentId: 'payment-1',
        amount: '1.00',
        full: false,
        ...over
    });

describe('a credit note stays inside what each VAT row has left', () => {
    beforeEach(seedStartingRates);

    it('issues a €10 note and says €20 was not covered when €30 was asked on a €10 invoice', async () => {
        const { orderId } = await invoicedLines([{ price: '10.00', quantity: 1 }]);

        const note = await credit(orderId, { amount: '30.00' });

        expect(note?.grandTotal).toBe('10.00');
        expect(await shortEvents()).toEqual([
            expect.objectContaining({
                asked: '30.00',
                credited: '10.00',
                uncovered: '20.00',
                currency: 'EUR'
            })
        ]);
    });

    it('writes no note and credited 0.00 once the invoice is credited in full', async () => {
        const { orderId } = await invoicedLines([{ price: '10.00', quantity: 1 }]);
        await credit(orderId, { amount: '10.00' });

        const second = await credit(orderId, { amount: '5.00' });

        expect(second).toBeUndefined();
        expect(await shortEvents()).toEqual([
            expect.objectContaining({ asked: '5.00', credited: '0.00', uncovered: '5.00' })
        ]);
    });

    it('writes no note worth 0.00 when a returned book finds nothing left on any row', async () => {
        const { orderId, productIds } = await invoicedLines([
            { price: '100.00', quantity: 1, taxClass: 'standard' },
            { price: '15.00', quantity: 4, taxClass: 'reduced' }
        ]);
        await credit(orderId, { amount: '160.00' });

        const returned = await credit(orderId, {
            amount: '15.00',
            goods: { lines: [{ productId: productIds[1], quantity: 1 }], shipping: '0.00' }
        });

        expect(returned).toBeUndefined();
        expect(await shortEvents()).toEqual([
            expect.objectContaining({ asked: '15.00', credited: '0.00', uncovered: '15.00' })
        ]);
        const counter = await creditNoteNumberCounterModel.findOne().lean();
        expect(counter?.seq).toBe(1);
    });

    it('returns the note a redelivered refund already has, and reports nothing short', async () => {
        const { orderId, invoice } = await invoicedLines([{ price: '25.00', quantity: 2 }]);
        const first = await credit(orderId, {
            refundId: 'refund-twice',
            amount: invoice.grandTotal,
            full: true
        });

        const again = await credit(orderId, {
            refundId: 'refund-twice',
            amount: invoice.grandTotal,
            full: true
        });

        expect(String(again?._id)).toBe(String(first?._id));
        expect(await shortEvents()).toEqual([]);
        expect(await invoicingRepository.findCreditNotesByOrderId(orderId)).toHaveLength(1);
    });

    it('credits what is left, once, for a full refund after earlier notes', async () => {
        const { orderId, invoice } = await invoicedLines([{ price: '25.00', quantity: 2 }]);
        await credit(orderId, { amount: '20.00' });

        const rest = await credit(orderId, { amount: invoice.grandTotal, full: true });

        expect(rest?.grandTotal).toBe('30.00');
        expect(await shortEvents()).toEqual([]);
    });

    it('takes goodwill off each row, then moves a capped return’s shortfall to the row with room', async () => {
        const { orderId, productIds } = await invoicedLines([
            { price: '100.00', quantity: 1, taxClass: 'standard' },
            { price: '100.00', quantity: 1, taxClass: 'reduced' }
        ]);
        await credit(orderId, { amount: '100.00' });

        const returned = await credit(orderId, {
            amount: '100.00',
            goods: { lines: [{ productId: productIds[0], quantity: 1 }], shipping: '0.00' }
        });

        // Goodwill took 50.00 from each row; the 22% row has 50.00 left, the other 50.00 goes to 10%.
        expect(returned?.grandTotal).toBe('100.00');
        expect(returned?.lines.map((line) => [line.taxRate, line.unitPrice])).toEqual(
            expect.arrayContaining([
                [0.22, '50.00'],
                [0.1, '50.00']
            ])
        );
        expect(returned?.lines.find((line) => line.taxRate === 0.22)).toMatchObject({
            returnedUnits: 1
        });
        expect(await shortEvents()).toEqual([]);
    });

    it('credits a partial goods refund at the sold row only, and keeps the delivery apart on a partial note', async () => {
        const { orderId, productIds } = await invoicedLines(
            [
                { price: '50.00', quantity: 2, taxClass: 'standard' },
                { price: '11.00', quantity: 1, taxClass: 'reduced' }
            ],
            { shippingCost: '10.00' }
        );

        const note = await credit(orderId, {
            amount: '50.00',
            goods: { lines: [{ productId: productIds[0], quantity: 1 }], shipping: '0.00' }
        });

        expect(note?.lines).toHaveLength(1);
        expect(note?.lines[0]).toMatchObject({ unitPrice: '50.00', taxRate: 0.22, quantity: 1 });
        expect(note?.shippingByRate).toEqual([]);
    });

    it('takes the delivery back on the note that asks for it, split by the rows it was charged at', async () => {
        const { orderId, productIds } = await invoicedLines(
            [
                { price: '50.00', quantity: 2, taxClass: 'standard' },
                { price: '11.00', quantity: 1, taxClass: 'reduced' }
            ],
            { shippingCost: '10.00' }
        );

        const note = await credit(orderId, {
            amount: '60.00',
            goods: { lines: [{ productId: productIds[0], quantity: 1 }], shipping: '10.00' }
        });

        const shipping = note?.shippingByRate ?? [];
        expect(shipping.length).toBeGreaterThan(0);
        expect(shipping.reduce((sum, row) => sum + Number(row.grossAmount), 0).toFixed(2)).toBe(
            '10.00'
        );
        expect(note?.grandTotal).toBe('60.00');
    });
});

/** An invoice of one exempt line (100.00 unless `price` says otherwise), billed to `country`. */
const exemptInvoice = (country: string, price = '100.00') =>
    Promise.resolve().then(async () => {
        const user = await buyer();
        const course = await createProduct({
            price,
            taxClass: 'zero',
            vatCategory: 'E',
            vatExemptionReason: 'art_10'
        });
        const order = await createOrder(user, [toOrderItem(course, 1)], {
            billingAddress: {
                fullName: 'Ada',
                street: '1 Way',
                city: 'Town',
                zip: '10000',
                country
            }
        });
        const orderId = String(order._id);
        await markPaid(orderId, undefined, new Date());
        await waitForInvoice(orderId);
        return orderId;
    });

describe('a credit note carries its documents’ terms', () => {
    beforeEach(seedStartingRates);
    beforeEach(seedStartingRules);

    it('carries the Natura code and reason of the line it takes back', async () => {
        const orderId = await exemptInvoice('IT');

        const note = await credit(orderId, { amount: '100.00', full: true });

        expect(note?.lines[0]).toMatchObject({
            vatCategory: 'E',
            vatExemptionReason: 'art_10',
            naturaCode: 'N4'
        });
    });

    it('stamps no note below the threshold, abroad or at home', async () => {
        const abroad = await exemptInvoice('DE', '50.00');
        const home = await exemptInvoice('IT', '50.00');

        const abroadNote = await credit(abroad, { amount: '50.00', full: true });
        const homeNote = await credit(home, { amount: '50.00', full: true });

        expect([abroadNote?.stampDuty, homeNote?.stampDuty]).toEqual([undefined, undefined]);
        expect(
            await outboxEventModel.countDocuments({
                name: 'invoicing.stamp_outside_sdi',
                'payload.documentKind': 'credit_note'
            })
        ).toBe(0);
    });

    it('stamps a note over the threshold, and tells staff when it goes to a buyer outside Italy under pdf', async () => {
        const abroad = await exemptInvoice('DE');
        const home = await exemptInvoice('IT');

        const abroadNote = await credit(abroad, { amount: '100.00', full: true });
        const homeNote = await credit(home, { amount: '100.00', full: true });

        expect(abroadNote?.stampDuty?.amount).toBe('2.00');
        expect(homeNote?.stampDuty?.amount).toBe('2.00');
        const rows = await outboxEventModel
            .find({ name: 'invoicing.stamp_outside_sdi', 'payload.documentKind': 'credit_note' })
            .lean();
        expect(rows.map((row) => row.payload)).toEqual([
            expect.objectContaining({
                documentId: String(abroadNote?._id),
                documentKind: 'credit_note'
            })
        ]);
    });
});

describe('a refund on a sale-record order writes a credit record', () => {
    beforeEach(seedStartingRates);

    it('numbers it by the sale record’s number and a sequence, with no stamp and no credit-note number', async () => {
        await invoicingSettingModel.deleteMany({});
        const { orderId, invoice } = await invoicedLines([{ price: '25.00', quantity: 2 }]);
        expect(invoice.kind).toBe('sale_record');

        const first = await credit(orderId, { amount: '10.00' });
        const second = await credit(orderId, { amount: '5.00' });

        expect([first?.kind, second?.kind]).toEqual(['credit_record', 'credit_record']);
        expect([first?.returnCode, second?.returnCode]).toEqual([
            `${invoice.number}-1`,
            `${invoice.number}-2`
        ]);
        expect(first?.stampDuty).toBeUndefined();
        expect(first?.transmission).toBeUndefined();
    });

    it('never gives two records of one sale record the same number, even when issued together', async () => {
        await invoicingSettingModel.deleteMany({});
        const { orderId } = await invoicedLines([{ price: '25.00', quantity: 2 }]);

        const outcomes = await Promise.allSettled([
            credit(orderId, { amount: '10.00' }),
            credit(orderId, { amount: '5.00' })
        ]);
        // A loser of the race aborts and its event is retried: the retry takes the next number.
        const retried = await Promise.all(
            outcomes.map((outcome, index) =>
                outcome.status === 'fulfilled'
                    ? Promise.resolve(outcome.value)
                    : credit(orderId, { amount: index === 0 ? '10.00' : '5.00' })
            )
        );

        const codes = retried.map((note) => note?.returnCode);
        expect(new Set(codes).size).toBe(2);
        const stored = await invoicingRepository.findCreditNotesByOrderId(orderId);
        expect(new Set(stored.map((note) => note.returnCode)).size).toBe(stored.length);
    });

    it('keeps the same caps', async () => {
        await invoicingSettingModel.deleteMany({});
        const { orderId } = await invoicedLines([{ price: '10.00', quantity: 1 }]);

        const note = await credit(orderId, { amount: '30.00' });

        expect(note?.grandTotal).toBe('10.00');
        expect(await shortEvents()).toEqual([expect.objectContaining({ uncovered: '20.00' })]);
    });
});
