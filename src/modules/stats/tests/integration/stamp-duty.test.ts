/**
 * @module
 * `GET /stats/stamp-duty` — the year's stamp duty by quarter, in two columns: the stamps of
 * documents the e-invoice network accepted ("via SdI", what the tax agency asks the shop to pay) and
 * every other frozen stamp ("frozen, not sent"). A credit note and a debit note each add their own.
 */
import '@tests/contract';
import { setupTestDb } from '@tests/setup-test-db';
import { api, authenticateAs } from '@tests/http';
import { setEnvironment } from '@tests/environment';
import { markPaid } from '@modules/orders/friends/payments';
import { createProduct } from '@modules/products/tests/factories';
import { createOrder, toOrderItem } from '@modules/orders/tests/factories';
import { seedStartingRates, seedStartingRules } from '@modules/tax-rules/tests/factories';
import { invoicingService } from '@modules/invoicing';
import { resetFakeEInvoice } from '@scenarios/support/doubles/invoicing/fake';
import { callerContextAs } from '@tests/callers';
import {
    issueCreditByHand,
    issueCreditNote,
    reverseCreditNote,
    buyer,
    seedInvoicingSetting,
    waitForInvoice
} from '@modules/invoicing/tests/factories';
import { shopDayOf, shopTimezone } from '@modules/shop';
import { yearInZone } from '@domain-primitives/time';

setupTestDb();
beforeEach(seedStartingRates);
beforeEach(seedStartingRules);
beforeEach(seedInvoicingSetting);
afterEach(resetFakeEInvoice);

/** A paid order of one exempt 100.00 line (stamped), invoiced under `provider`. */
const stampedInvoice = async (provider: 'fake' | 'pdf') => {
    setEnvironment({ NODE_EINVOICING_PROVIDER: provider });
    const user = await buyer();
    const course = await createProduct({
        price: '100.00',
        taxClass: 'zero',
        vatCategory: 'E',
        vatExemptionReason: 'art_10'
    });
    const order = await createOrder(user, [toOrderItem(course, 1)]);
    const orderId = String(order._id);
    await markPaid(orderId, undefined, new Date());
    await waitForInvoice(orderId);
    return orderId;
};

/** The current year of the shop's calendar. */
const thisYear = yearInZone(new Date(), shopTimezone());

/** The quarter of today, 1 to 4, in the shop's calendar. */
const thisQuarter = Math.ceil(Number(shopDayOf(new Date()).slice(5, 7)) / 3);

/** `GET /stats/stamp-duty` for the current year, as an administrator. */
const read = async () => {
    const { bearer } = await authenticateAs('admin');
    return api().get(`/stats/stamp-duty?year=${thisYear}`).set('Authorization', bearer);
};

describe('GET /stats/stamp-duty', () => {
    it('shows four quarters of zero for a year with no stamp', async () => {
        const response = await read();

        expect(response.status).toBe(200);
        expect(response.body.quarters).toHaveLength(4);
        for (const quarter of response.body.quarters)
            expect([quarter.viaSdi, quarter.frozenNotSent]).toEqual(['0.00', '0.00']);
    });

    it('puts an accepted document’s stamp in "via SdI" and an unsent one’s in "frozen, not sent"', async () => {
        await stampedInvoice('fake');
        await invoicingService.sweepTransmissions();
        await stampedInvoice('pdf');

        const { body } = await read();

        expect(body.quarters[thisQuarter - 1]).toMatchObject({
            viaSdi: '2.00',
            frozenNotSent: '2.00'
        });
    });

    it('adds a credit note’s own stamp to the quarter, once the network accepted the note', async () => {
        const orderId = await stampedInvoice('fake');
        await invoicingService.sweepTransmissions();
        await issueCreditNote({
            orderId,
            refundId: 'refund-1',
            paymentId: 'payment-1',
            amount: '100.00',
            full: true
        });
        await invoicingService.sweepTransmissions();

        const { body } = await read();

        expect(body.quarters[thisQuarter - 1]).toMatchObject({ viaSdi: '4.00' });
    });

    it('adds a debit note’s own stamp to the quarter, once the network accepted it', async () => {
        const orderId = await stampedInvoice('fake');
        const admin = callerContextAs('admin');
        const goodwill = await issueCreditByHand(
            orderId,
            { reason: 'Late parcel', goodwillAmount: '100.00' },
            admin
        );
        if (!goodwill.success) throw new Error('the goodwill note was refused');
        await reverseCreditNote(orderId, String(goodwill.data._id), admin);
        await invoicingService.sweepTransmissions();

        const { body } = await read();

        // The invoice's, the credit note's and the debit note's: 2.00 each.
        expect(body.quarters[thisQuarter - 1]).toMatchObject({ viaSdi: '6.00' });
    });

    it('is closed to a buyer, and refuses a missing year', async () => {
        const { bearer } = await authenticateAs('user');
        const { bearer: admin } = await authenticateAs('admin');

        const closed = await api()
            .get(`/stats/stamp-duty?year=${thisYear}`)
            .set('Authorization', bearer);
        const noYear = await api().get('/stats/stamp-duty').set('Authorization', admin);

        expect([closed.status, noYear.status]).toEqual([403, 422]);
    });
});
