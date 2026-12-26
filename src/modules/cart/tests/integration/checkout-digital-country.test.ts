/**
 * @module
 * What checkout refuses for digital content sold to a consumer across an EU border: a billing
 * country outside the EU (422), and the pause once this year's cross-border digital sales would pass
 * the shop's stop mark, or last year's went over the EU-wide threshold (409 and one staff to-do).
 * The shop's own country is never held to either.
 */
import { setupTestDb } from '@tests/setup-test-db';
import { testCallerContext } from '@tests/callers';
import { createProduct } from '@modules/products/tests/factories';
import { addressService } from '@modules/addresses';
import { seedStartingRates } from '@modules/tax-rules/tests/factories';
import { buyer, seedInvoicingSetting } from '@modules/invoicing/tests/factories';
import { findAllTasks } from '@modules/tasks/tests/factories';
import { invoicingService } from '@modules/invoicing';
import { resetDomainEvents } from '@kernel/events';
import { registerModules } from '@kernel/registry';
import { settleOutboxNudges } from '@kernel/outbox';
import { TaskReason } from '@types';
import { cartService } from '../../services';
import { enabledModules } from '../../../../modules';

jest.mock('@infrastructure/adapters/mailer', () => ({
    __esModule: true,
    enqueueEmail: jest.fn().mockResolvedValue(undefined)
}));

setupTestDb();
beforeEach(seedStartingRates);
beforeEach(() => {
    resetDomainEvents();
    registerModules(enabledModules);
});
afterEach(() => {
    resetDomainEvents();
    jest.restoreAllMocks();
});

/**
 * A shopper billed to `country` with one digital 122.00 line in the cart.
 * @param country - the billing country
 */
const digitalShopper = async (country: string) => {
    const user = await buyer();
    await addressService.create(user.id, {
        label: 'home',
        fullName: 'Hans Muller',
        street: '1 Strasse',
        city: 'Berlin',
        zip: '10115',
        country
    });
    const product = await createProduct({ price: '122.00', requiresShipping: false, onHand: 10 });
    await cartService.addItemById(user.id, String(product._id), 1);
    return user;
};

/**
 * Check out the user's cart, as the user.
 * @param userId - the shopper
 */
const checkOut = (userId: string) => cartService.orderConfirm(userId, testCallerContext, {});

/**
 * Check out a digital basket for a shopper whose billing address is in a country.
 * @param country - the billing country
 */
const checkOutFrom = (country: string) =>
    digitalShopper(country).then((shopper) => checkOut(shopper.id));

describe('digital content to another EU country', () => {
    beforeEach(() => seedInvoicingSetting({ stopMark: '150.00' }));

    it('refuses a billing country outside the EU with 422', async () => {
        const result = await checkOutFrom('CH');

        expect(result).toMatchObject({ success: false, status: 422 });
        expect(result.success ? undefined : result.errors[0].code).toBe(
            'CART_DIGITAL_COUNTRY_NOT_SUPPORTED'
        );
    });

    it('lets an EU buyer through under the stop mark, and the shop’s own country always', async () => {
        const eu = await checkOutFrom('DE');
        const home = await checkOutFrom('IT');

        expect([eu.success, home.success]).toEqual([true, true]);
    });

    it('answers 409 once this basket would pass the stop mark, and opens one staff to-do however often it is refused', async () => {
        await seedInvoicingSetting({
            stopMark: '90.00',
            createdAt: new Date(Date.now() + 60_000)
        });
        const first = await checkOutFrom('DE');
        const second = await checkOutFrom('FR');
        await settleOutboxNudges();

        expect([first, second]).toEqual([
            expect.objectContaining({ success: false, status: 409 }),
            expect.objectContaining({ success: false, status: 409 })
        ]);
        expect(first.success ? undefined : first.errors[0].code).toBe(
            'CART_DIGITAL_CROSS_BORDER_PAUSED'
        );
        const tasks = await findAllTasks();
        expect(
            tasks.filter((task) => task.review?.reason === TaskReason.digital_cross_border_paused)
        ).toHaveLength(1);
    });

    it('answers 409 for the whole year when last year’s count went over the EU-wide threshold', async () => {
        // The count is `invoicing`'s own read; the arithmetic of what counts is its conformance test.
        jest.spyOn(invoicingService, 'digitalSalesCount').mockResolvedValue({
            lastYear: '10000.01',
            thisYear: '0.00'
        });

        const result = await checkOutFrom('DE');

        expect(result).toMatchObject({ success: false, status: 409 });
    });

    it('never pauses the shop’s own country', async () => {
        await seedInvoicingSetting({ stopMark: '1.00', createdAt: new Date(Date.now() + 60_000) });

        const result = await checkOutFrom('IT');

        expect(result.success).toBe(true);
    });
});
