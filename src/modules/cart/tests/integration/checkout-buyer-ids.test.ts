/**
 * @module
 * What checkout copies from the billing address book entry onto the order: the buyer's IDs (tax
 * code, VAT number, network address), stored encrypted on the order's billing address, and the
 * "I want an invoice" box, stored on the order as `invoiceRequested`.
 */
import { setupTestDb } from '@tests/setup-test-db';
import { testCallerContext } from '@tests/callers';
import { buyer } from '@modules/invoicing/tests/factories';
import { createProduct } from '@modules/products/tests/factories';
import { addressService } from '@modules/addresses';
import { orderService } from '@modules/orders';
import { seedStartingRates } from '@modules/tax-rules/tests/factories';
import { resetDomainEvents } from '@kernel/events';
import { registerModules } from '@kernel/registry';
import { asSuccess } from '@tests/response';
import { cartRepository } from '../../repository';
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
afterEach(() => resetDomainEvents());

/** A shopper whose only address carries the IDs, with a pickup basket ready. */
const shopperWithIds = async () => {
    const user = await buyer();
    await addressService.create(user.id, {
        label: 'work',
        fullName: 'Rossi Srl',
        street: 'Via Roma 1',
        city: 'Modena',
        zip: '41121',
        country: 'IT',
        taxCode: 'RSSMRA80A01H501U',
        vatNumber: 'IT01234567890',
        networkAddress: { kind: 'pec', value: 'rossi@pec.example.it' }
    });
    const product = await createProduct({ onHand: 10 });
    await cartService.addItemById(user.id, String(product._id), 1);
    await cartRepository.setShippingMethod(user.id, 'pickup');
    return user;
};

describe('checkout copies the buyer IDs onto the order', () => {
    it('freezes tax code, VAT number and network address on the billing address, readable through the order door', async () => {
        const user = await shopperWithIds();

        const result = await cartService.orderConfirm(user.id, testCallerContext, {});

        const order = asSuccess(result).data;
        expect(orderService.billingAddressOf(order)).toMatchObject({
            taxCode: 'RSSMRA80A01H501U',
            vatNumber: 'IT01234567890',
            networkAddress: { kind: 'pec', value: 'rossi@pec.example.it' }
        });
        // Encrypted at rest: the plain value is not in the stored document.
        expect(JSON.stringify(order.billingAddress)).not.toContain('RSSMRA80A01H501U');
    });

    it('stores the "I want an invoice" box on the order, and leaves it unset when the buyer never answered', async () => {
        const asked = await shopperWithIds();
        const silent = await shopperWithIds();

        const withBox = await cartService.orderConfirm(asked.id, testCallerContext, {
            invoiceRequested: true
        });
        const without = await cartService.orderConfirm(silent.id, testCallerContext, {});

        expect(asSuccess(withBox).data.invoiceRequested).toBe(true);
        expect(asSuccess(without).data.invoiceRequested).toBeUndefined();
    });
});
