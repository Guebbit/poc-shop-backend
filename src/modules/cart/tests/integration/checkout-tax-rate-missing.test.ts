/**
 * @module
 * A checkout for a product whose tax class has no VAT rate in force: refused with
 * `CART_TAX_RATE_MISSING` before anything is written or held, and the shop's staff are told through
 * one `tax_rate_missing` to-do per class, which closes when a rate is added for the class. The real
 * modules are registered, so the refusal travels the way it does in production.
 */

import { setupTestDb } from '@tests/setup-test-db';
import { testCallerContext } from '@tests/callers';
import { giveAddress } from '@modules/addresses/tests/factories';
import { createUser } from '@modules/users/tests/factories';
import { createProduct, countersOf } from '@modules/products/tests/factories';
import { countOrders } from '@modules/orders/tests/factories';
import { findAllTasks } from '@modules/tasks/tests/factories';
import { addRate, dayFromToday } from '@modules/tax-rules/tests/factories';
import { taxRulesService } from '@modules/tax-rules';
import { startOfShopDay } from '@modules/shop';
import { resetDomainEvents } from '@kernel/events';
import { registerModules } from '@kernel/registry';
import { settleOutboxNudges } from '@kernel/outbox';
import { TaskReason, TaskStatus } from '@types';
import { cartRepository } from '../../repository';
import { cartService } from '../../services';
import { enabledModules } from '../../../../modules';

// The queue, not the mail: opening a task tells the staff who work it.
jest.mock('@infrastructure/adapters/mailer', () => ({
    __esModule: true,
    enqueueEmail: jest.fn().mockResolvedValue(undefined)
}));

setupTestDb();

beforeEach(() => {
    resetDomainEvents();
    registerModules(enabledModules);
});
afterEach(() => resetDomainEvents());

/** The standard class has a rate, as in every shop that is set up; `reduced` has none. */
const standardOnly = () =>
    addRate({ taxClass: 'standard', rate: 0.22, validFrom: startOfShopDay(dayFromToday(-30)) });

/** Makes each shopper's account its own. */
let shoppers = 0;

/**
 * A shopper with one product of a class in the cart, ready to check out.
 * @param taxClass - the product's tax class
 */
const shopperWith = async (taxClass: 'standard' | 'reduced') => {
    shoppers += 1;
    const user = await createUser({
        email: `shopper${String(shoppers)}@example.com`,
        username: `shopper${String(shoppers)}`
    });
    await giveAddress(user.id);
    const product = await createProduct({ onHand: 10, taxClass, title: 'A Book' });
    await cartService.addItemById(user.id, String(product._id), 2);
    await cartRepository.setShippingMethod(user.id, 'pickup');
    return { user, product };
};

/** Check out, as the cart holds it. */
const checkOut = (userId: string) => cartService.orderConfirm(userId, testCallerContext, undefined);

/** The open to-dos about a missing rate. */
const openMissingRateTasks = () =>
    findAllTasks().then((tasks) =>
        tasks.filter(
            ({ review, status }) =>
                review?.reason === TaskReason.tax_rate_missing && status === TaskStatus.new
        )
    );

describe('a checkout whose product has no rate in force', () => {
    beforeEach(standardOnly);

    it('is refused with CART_TAX_RATE_MISSING naming the product, and moves nothing', async () => {
        const { user, product } = await shopperWith('reduced');

        const result = await checkOut(user.id);

        expect(result.success).toBe(false);
        if (result.success) return;
        expect(result.status).toBe(409);
        expect(result.errors[0]).toMatchObject({
            code: 'CART_TAX_RATE_MISSING',
            details: {
                lines: [{ productId: String(product._id), title: 'A Book', taxClass: 'reduced' }]
            }
        });
        expect(await countOrders()).toBe(0);
        expect(await countersOf(product._id)).toEqual({ onHand: 10, reserved: 0, available: 10 });
    });

    it('opens one to-do for the class, however often a buyer is refused', async () => {
        const first = await shopperWith('reduced');
        await checkOut(first.user.id);
        const second = await shopperWith('reduced');
        await checkOut(second.user.id);

        const tasks = await openMissingRateTasks();

        expect(tasks).toHaveLength(1);
        expect(tasks[0].routeSet).toBe('TaxRuleManagement');
        expect(tasks[0].links).toMatchObject([{ type: 'tax_class', id: 'reduced' }]);
    });

    it('closes the to-do when a rate starting today is added, and the same cart then checks out', async () => {
        const { user } = await shopperWith('reduced');
        await checkOut(user.id);

        await taxRulesService.addTaxRate(
            { taxClass: 'reduced', rate: 0.1, validFrom: dayFromToday(0) },
            testCallerContext
        );
        await settleOutboxNudges();

        expect(await openMissingRateTasks()).toHaveLength(0);
        const awaited = await checkOut(user.id);
        expect(awaited.success).toBe(true);
    });

    it('closes the to-do for a rate that only starts later, and the next refusal opens it again', async () => {
        const { user } = await shopperWith('reduced');
        await checkOut(user.id);

        await taxRulesService.addTaxRate(
            { taxClass: 'reduced', rate: 0.1, validFrom: dayFromToday(3) },
            testCallerContext
        );
        await settleOutboxNudges();

        expect(await openMissingRateTasks()).toHaveLength(0);
        // Sales are still refused today, and that refusal tells the staff again.
        const awaited = await checkOut(user.id);
        expect(awaited.success).toBe(false);
        expect(await openMissingRateTasks()).toHaveLength(1);
    });

    it('does not touch a product whose class has its rate', async () => {
        const { user } = await shopperWith('standard');

        const awaited = await checkOut(user.id);

        expect(awaited.success).toBe(true);
        expect(await openMissingRateTasks()).toHaveLength(0);
    });
});

describe('a shop with no rate at all', () => {
    it('refuses even a standard-class product, and opens a to-do for the standard class', async () => {
        const { user } = await shopperWith('standard');

        const result = await checkOut(user.id);

        expect(result.success).toBe(false);
        const awaited = await openMissingRateTasks();
        expect(awaited.map(({ links }) => links?.[0].id)).toEqual(['standard']);
    });

    it('opens a to-do for each class that is missing, the standard one included', async () => {
        const { user } = await shopperWith('reduced');

        await checkOut(user.id);

        const awaited = await openMissingRateTasks();

        expect(awaited.map(({ links }) => links?.[0].id).toSorted()).toEqual([
            'reduced',
            'standard'
        ]);
    });
});
