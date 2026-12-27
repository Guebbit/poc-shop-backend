/**
 * @module
 * A staff order for a product whose tax class has no VAT rate in force: refused with
 * `ORDER_TAX_RATE_MISSING`, naming each line, before anything is written or held. The same refusal
 * event as a checkout's, so the same one to-do per class.
 */

import { setupTestDb } from '@tests/setup-test-db';
import { callerContextAs } from '@tests/callers';
import { asReject } from '@tests/response';
import { createUser } from '@modules/users/tests/factories';
import { createProduct, countersOf } from '@modules/products/tests/factories';
import { findAllTasks } from '@modules/tasks/tests/factories';
import { addRate, dayFromToday } from '@modules/tax-rules/tests/factories';
import { startOfShopDay } from '@modules/shop';
import { resetDomainEvents } from '@kernel/events';
import { registerModules } from '@kernel/registry';
import { TaskReason } from '@types';
import { orderService } from '../../services';
import { countOrders } from '../factories';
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
    return addRate({
        taxClass: 'standard',
        rate: 0.22,
        validFrom: startOfShopDay(dayFromToday(-30))
    });
});
afterEach(() => resetDomainEvents());

describe('create — a class with no rate in force', () => {
    it('answers 409 ORDER_TAX_RATE_MISSING naming the line, writes nothing and holds nothing', async () => {
        const user = await createUser();
        const book = await createProduct({ onHand: 5, taxClass: 'reduced', title: 'A Book' });

        const result = asReject(
            await orderService.create(
                user.id,
                user.email,
                [{ productId: String(book._id), quantity: 2 }],
                callerContextAs('admin')
            )
        );

        expect(result.status).toBe(409);
        expect(result.errors[0]).toMatchObject({
            code: 'ORDER_TAX_RATE_MISSING',
            details: {
                lines: [{ productId: String(book._id), title: 'A Book', taxClass: 'reduced' }]
            }
        });
        expect(await countOrders()).toBe(0);
        expect(await countersOf(book._id)).toEqual({ onHand: 5, reserved: 0, available: 5 });
    });

    it('opens the to-do for the class the order needed', async () => {
        const user = await createUser();
        const book = await createProduct({ onHand: 5, taxClass: 'reduced' });

        await orderService.create(
            user.id,
            user.email,
            [{ productId: String(book._id), quantity: 1 }],
            callerContextAs('admin')
        );

        const all = await findAllTasks();
        const tasks = all.filter(({ review }) => review?.reason === TaskReason.tax_rate_missing);
        expect(tasks.map(({ links }) => links?.[0].id)).toEqual(['reduced']);
    });
});
