/**
 * @module
 * The day the money arrived: a card payment takes it from the provider's `chargedAt`, a hand-recorded
 * one from the staff's own typed day; it rates the order's VAT, dates its invoice and starts the
 * goodwill VAT window. A day no rate or reason covers is refused before anything is written, and a
 * digital order's card must come from the EU and agree with the billing country.
 */
import '@tests/contract';
import { setupTestDb } from '@tests/setup-test-db';
import { api, authenticateAs, loginBearer } from '@tests/http';
import { buyer } from '@modules/invoicing/tests/factories';
import { createProduct } from '@modules/products/tests/factories';
import { createOrder, readOrder, toOrderItem } from '@modules/orders/tests/factories';
import { callerContextAs, asCustomer, testCallerContext } from '@tests/callers';
import { asReject } from '@tests/response';
import { outboxEventModel, settleOutboxNudges } from '@kernel/outbox';
import { resetDomainEvents } from '@kernel/events';
import { startOfShopDay } from '@modules/shop';
import {
    addExemptionReason,
    addRate,
    allowCategories,
    clearRates,
    dayFromToday,
    seedStartingRates,
    seedStartingRules,
    startingRate
} from '@modules/tax-rules/tests/factories';
import paymentsModule from '@modules/payments/module';
import { registerCheckoutModules } from '@tests/checkout-modules';
import { fakePaymentProvider, setFakeReceipt } from '@scenarios/support/doubles/payments/fake';
import { paymentService } from '../../services';
import { paymentRepository } from '../../repository';
import { transferOrder } from '../factories';

setupTestDb();
beforeEach(seedStartingRates);
beforeEach(seedStartingRules);
beforeEach(() => {
    registerCheckoutModules([paymentsModule]);
});
afterEach(() => {
    resetDomainEvents();
    jest.restoreAllMocks();
});

/** A card the fake provider settles. */
const GOOD_METHOD = 'pm_card_visa';

/** An unpaid 50.00 order with an intent open on it. */
const openIntent = async (extras: Parameters<typeof createOrder>[2] = {}, digital = false) => {
    const user = await buyer();
    const product = await createProduct({
        price: '25.00',
        onHand: 10,
        ...(digital ? { requiresShipping: false } : {})
    });
    const order = await createOrder(user, [toOrderItem(product, 2)], extras);
    const orderId = String(order._id);
    const intent = await paymentService.createIntent(orderId, asCustomer(user.id));
    const payment = await paymentRepository.findByOrderId(orderId);
    return {
        user,
        orderId,
        paymentId: String(intent.success && intent.data?.id),
        providerRef: String(payment?.providerRef)
    };
};

/** The money day the order's payment stored. */
const receivedAtOf = (orderId: string) =>
    paymentRepository.findByOrderId(orderId).then((payment) => payment?.receivedAt);

/** The status of the order's payment. */
const paymentStatusOf = (orderId: string) =>
    paymentRepository.findByOrderId(orderId).then((payment) => payment?.status);

/** The status of the stored order. */
const orderStatusOf = (orderId: string) => readOrder(orderId).then((order) => order?.status);

/** The one line of the stored order. */
const lineOf = (orderId: string) => readOrder(orderId).then((order) => order?.items[0].product);

/**
 * An order line frozen as exempt at checkout (rate 0, category `E`, a reason with its words) though
 * its class is rated: what a class that was 0 % when the buyer ordered looks like once it is rated
 * again. `toOrderItem` freezes a rated class as taxed, so the exempt freeze is written out.
 * @param product - a product of a rated class
 * @param reason - the key of the reason the line carries
 */
const exemptLineOf = (product: Parameters<typeof toOrderItem>[0], reason: string) => {
    const item = toOrderItem(product, 1);
    return {
        ...item,
        product: {
            ...item.product,
            taxRate: 0,
            vatCategory: 'E' as const,
            vatExemptionReason: reason,
            naturaCode: 'N4',
            exemptionText: 'old words',
            legalReference: 'old'
        }
    };
};

/** Rates for a class: the old one up to yesterday, the new one from today. */
const rateChangedToday = async () => {
    await clearRates('standard');
    await addRate({
        taxClass: 'standard',
        rate: 0.22,
        validFrom: startOfShopDay(dayFromToday(-30))
    });
    await addRate({
        taxClass: 'standard',
        rate: 0.25,
        validFrom: startOfShopDay(dayFromToday(0))
    });
};

/** A billing address in `country`, as the order's extras. */
const billing = (country: string) => ({
    billingAddress: { fullName: 'Hans', street: '1 Str', city: 'Berlin', zip: '10115', country }
});

/** Confirm an intent with a card, as its buyer. */
const pay = (
    { user, paymentId }: { user: { id: string }; paymentId: string },
    card: string,
    confirmCardCountry?: boolean
) =>
    paymentService.confirmPayment(
        paymentId,
        card,
        asCustomer(user.id),
        testCallerContext,
        confirmCardCountry
    );

describe('a card payment’s money day', () => {
    it('stores receivedAt from the provider’s chargedAt when the payment succeeds', async () => {
        const { user, orderId, paymentId, providerRef } = await openIntent();
        const chargedAt = new Date('2026-11-30T23:30:00Z');
        setFakeReceipt(providerRef, { chargedAt });

        await paymentService.confirmPayment(
            paymentId,
            GOOD_METHOD,
            asCustomer(user.id),
            testCallerContext
        );

        expect(await receivedAtOf(orderId)).toEqual(chargedAt);
    });

    it('stores none while the payment is still processing', async () => {
        const { user, orderId, paymentId } = await openIntent();
        jest.spyOn(fakePaymentProvider, 'confirm').mockResolvedValueOnce({ status: 'processing' });

        await paymentService.confirmPayment(
            paymentId,
            GOOD_METHOD,
            asCustomer(user.id),
            testCallerContext
        );

        expect(await receivedAtOf(orderId)).toBeUndefined();
    });

    it('refuses a success that names no chargedAt as a receipt mismatch, and the order stays unpaid', async () => {
        const { user, orderId, paymentId } = await openIntent();
        jest.spyOn(fakePaymentProvider, 'confirm').mockResolvedValueOnce({
            status: 'succeeded',
            amountReceived: '50.00',
            currency: 'EUR',
            paymentId
        });

        const result = await paymentService.confirmPayment(
            paymentId,
            GOOD_METHOD,
            asCustomer(user.id),
            testCallerContext
        );
        await settleOutboxNudges();

        expect(asReject(result).status).toBe(409);
        expect(await orderStatusOf(orderId)).not.toBe('paid');
        const mismatch = await outboxEventModel.findOne({ name: 'payment.amount_mismatch' }).lean();
        expect(mismatch?.payload).toMatchObject({ fields: ['chargedAt'] });
    });
});

describe('a hand-recorded payment’s money day', () => {
    it('rates the order on the typed day, not on the day it was recorded', async () => {
        await rateChangedToday();
        const { order } = await transferOrder();

        await paymentService.recordOfflinePayment(
            String(order._id),
            {
                method: 'bank_transfer',
                reference: 'line 1',
                receivedAt: new Date(`${dayFromToday(-2)}T12:00:00Z`).toISOString()
            },
            callerContextAs('admin')
        );

        const line = await lineOf(String(order._id));
        expect(line?.taxRate).toBe(0.22);
        const received = await receivedAtOf(String(order._id));
        expect(received?.toISOString()).toBe(
            new Date(`${dayFromToday(-2)}T12:00:00Z`).toISOString()
        );
    });

    it('rates on today’s rate when no day is typed', async () => {
        await rateChangedToday();
        const { order } = await transferOrder();

        await paymentService.recordOfflinePayment(
            String(order._id),
            { method: 'bank_transfer', reference: 'line 2' },
            callerContextAs('admin')
        );

        const line = await lineOf(String(order._id));
        expect(line?.taxRate).toBe(0.25);
    });

    it('refuses a day before the class’s first rate with 422 on receivedAt, writes no payment row and leaves the order unpaid', async () => {
        await clearRates('standard');
        await addRate({
            taxClass: 'standard',
            rate: 0.22,
            validFrom: startOfShopDay(dayFromToday(-1))
        });
        const { order, payment } = await transferOrder();
        const day = new Date(`${dayFromToday(-5)}T12:00:00Z`).toISOString();

        const result = await paymentService.recordOfflinePayment(
            String(order._id),
            { method: 'bank_transfer', reference: 'line 3', receivedAt: day },
            callerContextAs('admin')
        );

        expect(asReject(result).status).toBe(422);
        expect(asReject(result).errors[0].details?.field).toBe('receivedAt');
        expect(await orderStatusOf(String(order._id))).toBe('pending');
        expect(await paymentStatusOf(String(order._id))).toBe(payment.status);
    });

    it('leaves a card intent open at the provider when the day it refuses is the typed one', async () => {
        await clearRates('standard');
        await addRate({
            taxClass: 'standard',
            rate: 0.22,
            validFrom: startOfShopDay(dayFromToday(-1))
        });
        const { orderId, providerRef } = await openIntent();
        const cancel = jest.spyOn(fakePaymentProvider, 'cancel');

        const result = await paymentService.recordOfflinePayment(
            orderId,
            {
                method: 'bank_transfer',
                reference: 'line 3b',
                receivedAt: new Date(`${dayFromToday(-5)}T12:00:00Z`).toISOString()
            },
            callerContextAs('admin')
        );

        expect(asReject(result).status).toBe(422);
        expect(cancel).not.toHaveBeenCalled();
        const stored = await paymentRepository.findByOrderId(orderId);
        expect(stored?.providerRef).toBe(providerRef);
    });

    it('refuses a day before the first entry of the reason a 0 % line carries, and records it once staff add the earlier one', async () => {
        await addExemptionReason({
            key: 'art_new',
            naturaCode: 'N4',
            validFrom: startOfShopDay(dayFromToday(-1))
        });
        const user = await buyer();
        const course = await createProduct({
            price: '20.00',
            taxClass: 'zero',
            vatCategory: 'E',
            vatExemptionReason: 'art_new'
        });
        const order = await createOrder(user, [toOrderItem(course, 1)], {
            paymentMethod: 'bank_transfer'
        });
        await paymentService.openTransferPayment(String(order._id));
        const day = new Date(`${dayFromToday(-5)}T12:00:00Z`).toISOString();

        const refused = await paymentService.recordOfflinePayment(
            String(order._id),
            { method: 'bank_transfer', reference: 'reason 1', receivedAt: day },
            callerContextAs('admin')
        );
        await addExemptionReason({
            key: 'art_new',
            naturaCode: 'N4',
            validFrom: startOfShopDay(dayFromToday(-10))
        });
        const accepted = await paymentService.recordOfflinePayment(
            String(order._id),
            { method: 'bank_transfer', reference: 'reason 2', receivedAt: day },
            callerContextAs('admin')
        );

        expect(asReject(refused).status).toBe(422);
        expect(asReject(refused).errors[0].details?.field).toBe('receivedAt');
        expect(accepted.success).toBe(true);
    });

    it('asks no reason of an exempt line whose class is above 0 % on the received day, though the reason did not exist yet', async () => {
        await addExemptionReason({
            key: 'art_new',
            naturaCode: 'N4',
            validFrom: startOfShopDay(dayFromToday(-1))
        });
        const user = await buyer();
        const product = await createProduct({
            price: '20.00',
            taxClass: 'standard',
            vatCategory: 'E',
            vatExemptionReason: 'art_new'
        });
        const order = await createOrder(user, [exemptLineOf(product, 'art_new')], {
            paymentMethod: 'bank_transfer'
        });
        await paymentService.openTransferPayment(String(order._id));

        const result = await paymentService.recordOfflinePayment(
            String(order._id),
            {
                method: 'bank_transfer',
                reference: 'reason 3',
                receivedAt: new Date(`${dayFromToday(-5)}T12:00:00Z`).toISOString()
            },
            callerContextAs('admin')
        );

        expect(result.success).toBe(true);
        const line = await lineOf(String(order._id));
        expect(line).toMatchObject({ vatCategory: 'S', taxRate: startingRate('standard') });
    });

    it('records the same day once staff add the earlier rate', async () => {
        await clearRates('standard');
        await addRate({
            taxClass: 'standard',
            rate: 0.22,
            validFrom: startOfShopDay(dayFromToday(-1))
        });
        const { order } = await transferOrder();
        const day = new Date(`${dayFromToday(-5)}T12:00:00Z`).toISOString();
        await addRate({
            taxClass: 'standard',
            rate: 0.2,
            validFrom: startOfShopDay(dayFromToday(-10))
        });

        const result = await paymentService.recordOfflinePayment(
            String(order._id),
            { method: 'bank_transfer', reference: 'line 4', receivedAt: day },
            callerContextAs('admin')
        );

        expect(result.success).toBe(true);
        const line = await lineOf(String(order._id));
        expect(line?.taxRate).toBe(0.2);
    });

    it('does not ask a reason of a line whose class is above 0 % that day', async () => {
        const { order } = await transferOrder();

        const result = await paymentService.recordOfflinePayment(
            String(order._id),
            { method: 'bank_transfer', reference: 'line 5' },
            callerContextAs('admin')
        );

        expect(result.success).toBe(true);
        const line = await lineOf(String(order._id));
        expect(line?.taxRate).toBe(startingRate('standard'));
    });

    it('turns an exempt line back to taxed, and clears its reason, when its class is above 0 % that day', async () => {
        const user = await buyer();
        const product = await createProduct({
            price: '20.00',
            taxClass: 'standard',
            vatCategory: 'E',
            vatExemptionReason: 'art_10'
        });
        const order = await createOrder(user, [exemptLineOf(product, 'art_10')], {
            paymentMethod: 'bank_transfer'
        });
        await paymentService.openTransferPayment(String(order._id));

        const result = await paymentService.recordOfflinePayment(
            String(order._id),
            { method: 'bank_transfer', reference: 'line 5b' },
            callerContextAs('admin')
        );

        expect(result.success).toBe(true);
        const line = await lineOf(String(order._id));
        expect(line).toMatchObject({ vatCategory: 'S', taxRate: startingRate('standard') });
        expect(line?.vatExemptionReason).toBeUndefined();
        expect(line?.naturaCode).toBeUndefined();
        expect(line?.exemptionText).toBeUndefined();
        expect(line?.legalReference).toBeUndefined();
    });

    it('flags a transfer on digital lines for staff with the settlement', async () => {
        const user = await buyer();
        const product = await createProduct({ price: '20.00', requiresShipping: false });
        const order = await createOrder(user, [toOrderItem(product, 1)], {
            paymentMethod: 'bank_transfer'
        });
        await paymentService.openTransferPayment(String(order._id));

        await paymentService.recordOfflinePayment(
            String(order._id),
            { method: 'bank_transfer', reference: 'line 6' },
            callerContextAs('admin')
        );
        await settleOutboxNudges();

        const rows = await outboxEventModel
            .find({ name: 'payment.digital_country_unverified' })
            .lean();
        expect(rows.map((row) => row.payload)).toContainEqual(
            expect.objectContaining({ orderId: String(order._id) })
        );
    });
});

describe('the card of a digital order', () => {
    it('refuses a card issued outside the EU', async () => {
        const intent = await openIntent(billing('DE'), true);

        const result = await pay(intent, 'pm_card_country_ch');

        expect(asReject(result).errors[0].code).toBe('PAYMENT_CARD_COUNTRY_NOT_SUPPORTED');
    });

    it('refuses an EU card that disagrees with the billing country, unless the buyer confirmed it', async () => {
        const unconfirmed = await openIntent(billing('DE'), true);
        const confirmed = await openIntent(
            { ...billing('DE'), billingCountryConfirmed: true },
            true
        );

        const refused = await pay(unconfirmed, 'pm_card_country_fr');
        const accepted = await pay(confirmed, 'pm_card_country_fr');

        expect(asReject(refused).errors[0].code).toBe('PAYMENT_CARD_COUNTRY_MISMATCH');
        expect(accepted.success).toBe(true);
    });

    it('lets the buyer confirm the billing country on the confirm itself, after the mismatch', async () => {
        const intent = await openIntent(billing('DE'), true);

        const refused = await pay(intent, 'pm_card_country_fr');
        const retried = await pay(intent, 'pm_card_country_fr', true);

        expect(asReject(refused).errors[0].code).toBe('PAYMENT_CARD_COUNTRY_MISMATCH');
        expect(retried.success).toBe(true);
    });

    it('still refuses a card outside the EU that comes with the tick', async () => {
        const intent = await openIntent(billing('DE'), true);

        const result = await pay(intent, 'pm_card_country_ch', true);

        expect(asReject(result).errors[0].code).toBe('PAYMENT_CARD_COUNTRY_NOT_SUPPORTED');
    });

    it('asks nothing of a physical order’s card', async () => {
        const intent = await openIntent(billing('DE'));

        const result = await pay(intent, 'pm_card_country_ch');

        expect(result.success).toBe(true);
    });
});

describe('the payments read, staff side', () => {
    it('finds card payments by the day they were received, not only hand-recorded ones', async () => {
        const { user, paymentId, providerRef } = await openIntent();
        setFakeReceipt(providerRef, { chargedAt: new Date('2026-10-15T10:00:00Z') });
        await paymentService.confirmPayment(
            paymentId,
            GOOD_METHOD,
            asCustomer(user.id),
            testCallerContext
        );
        const { bearer } = await authenticateAs('admin');

        const inside = await api()
            .get('/payments?receivedFrom=2026-10-15T00:00:00Z&receivedTo=2026-10-16T00:00:00Z')
            .set('Authorization', bearer);
        const outside = await api()
            .get('/payments?receivedFrom=2026-10-16T00:00:00Z&receivedTo=2026-10-17T00:00:00Z')
            .set('Authorization', bearer);

        expect(inside.body.items.map((row: { id: string }) => row.id)).toContain(paymentId);
        expect(outside.body.items.map((row: { id: string }) => row.id)).not.toContain(paymentId);
    });

    it('never publishes the card country it stored, on the list or on the payment itself', async () => {
        const intent = await openIntent(billing('DE'), true);
        await pay(intent, 'pm_card_country_de');
        const { bearer } = await authenticateAs('admin');

        const list = await api().get('/payments').set('Authorization', bearer);
        const one = await api().get(`/payments/${intent.paymentId}`).set('Authorization', bearer);

        expect(list.status).toBe(200);
        expect(one.status).toBe(200);
        expect(JSON.stringify(list.body)).not.toContain('cardCountry');
        expect(one.body).not.toHaveProperty('cardCountry');
        const stored = await paymentRepository.findById(intent.paymentId);
        expect(stored?.cardCountry).toBe('DE');
    });

    it('sends goodwillVatUntil to staff: the received day plus the window in force that day', async () => {
        const { user, paymentId, providerRef } = await openIntent();
        setFakeReceipt(providerRef, { chargedAt: new Date('2026-10-15T10:00:00Z') });
        await paymentService.confirmPayment(
            paymentId,
            GOOD_METHOD,
            asCustomer(user.id),
            testCallerContext
        );
        const { bearer } = await authenticateAs('admin');

        const staff = await api().get(`/payments/${paymentId}`).set('Authorization', bearer);

        expect(staff.status).toBe(200);
        expect(staff.body.goodwillVatUntil).toBe('2027-10-15');
    });

    it('leaves goodwillVatUntil out of the payer’s own read', async () => {
        const { user, paymentId, providerRef } = await openIntent();
        setFakeReceipt(providerRef, { chargedAt: new Date('2026-10-15T10:00:00Z') });
        await paymentService.confirmPayment(
            paymentId,
            GOOD_METHOD,
            asCustomer(user.id),
            testCallerContext
        );
        const bearer = await loginBearer(user.email);

        const own = await api().get(`/payments/${paymentId}`).set('Authorization', bearer);

        expect(own.status).toBe(200);
        expect(own.body.goodwillVatUntil).toBeUndefined();
    });

    it('sends no goodwillVatUntil when the country entry in force has no window', async () => {
        await allowCategories(['S', 'E']);
        const { user, paymentId, providerRef } = await openIntent();
        setFakeReceipt(providerRef, { chargedAt: new Date() });
        await paymentService.confirmPayment(
            paymentId,
            GOOD_METHOD,
            asCustomer(user.id),
            testCallerContext
        );
        const { bearer } = await authenticateAs('admin');

        const staff = await api().get(`/payments/${paymentId}`).set('Authorization', bearer);

        expect(staff.status).toBe(200);
        expect(staff.body.goodwillVatUntil).toBeUndefined();
    });
});
