/**
 * @module
 * Checkout refuses an invoice the shop could not issue: a buyer in the shop's own country, with no
 * VAT number, whose tax code the settings ask for and the billing address lacks. A foreign buyer, a
 * buyer with a VAT number or a tax code, and an order that only gets a sale record all pass.
 */
import { setupTestDb } from '@tests/setup-test-db';
import { testCallerContext } from '@tests/callers';
import { createProduct } from '@modules/products/tests/factories';
import { addressService } from '@modules/addresses';
import { seedStartingRates } from '@modules/tax-rules/tests/factories';
import { buyer, seedInvoicingSetting } from '@modules/invoicing/tests/factories';
import { resetDomainEvents } from '@kernel/events';
import { registerModules } from '@kernel/registry';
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
});

/**
 * A shopper with one digital line in the cart and a billing address in `country`.
 * @param country - the billing country
 * @param ids - the buyer's own IDs on that address
 */
const shopper = async (country: string, ids: { taxCode?: string; vatNumber?: string } = {}) => {
    const user = await buyer();
    await addressService.create(user.id, {
        label: 'home',
        fullName: 'Mario Rossi',
        street: 'Via Emilia 1',
        city: 'Bologna',
        zip: '40100',
        country,
        ...ids
    });
    const product = await createProduct({ price: '12.00', requiresShipping: false, onHand: 10 });
    await cartService.addItemById(user.id, String(product._id), 1);
    return user;
};

/**
 * A new shopper billed in `country` checks out, optionally asking for an invoice.
 * @param country - the billing country
 * @param options - the buyer's own IDs on that address, and the "I want an invoice" tick
 */
const checkOutFrom = (
    country: string,
    options: { taxCode?: string; vatNumber?: string; invoiceRequested?: boolean } = {}
) => {
    const { invoiceRequested, ...ids } = options;
    return shopper(country, ids).then((user) =>
        cartService.orderConfirm(
            user.id,
            testCallerContext,
            invoiceRequested === undefined ? {} : { invoiceRequested }
        )
    );
};

describe('the buyer’s tax code at checkout', () => {
    beforeEach(() =>
        seedInvoicingSetting({ consumerInvoicePolicy: 'always', askedIds: ['tax_code'] })
    );

    it('refuses an Italian consumer with no tax code, as a field error on the billing address', async () => {
        const result = await checkOutFrom('IT');

        expect(result).toMatchObject({ success: false, status: 422 });
        const error = result.success ? undefined : result.errors[0];
        expect(error).toMatchObject({
            code: 'CART_BUYER_TAX_CODE_REQUIRED',
            details: { field: 'billingAddressId' }
        });
    });

    it('lets through a billing address with a tax code, with a VAT number, or abroad', async () => {
        const results = [
            await checkOutFrom('IT', { taxCode: 'RSSMRA80A01H501U' }),
            await checkOutFrom('IT', { vatNumber: 'IT12345678901' }),
            await checkOutFrom('DE')
        ];

        expect(results.map((result) => result.success)).toEqual([true, true, true]);
    });

    it('asks nothing of an order that only gets a sale record, but does of one that asks for an invoice', async () => {
        await seedInvoicingSetting({
            consumerInvoicePolicy: 'on_request',
            askedIds: ['tax_code'],
            createdAt: new Date(Date.now() + 60_000)
        });

        const receipt = await checkOutFrom('IT');
        const invoice = await checkOutFrom('IT', { invoiceRequested: true });

        expect(receipt.success).toBe(true);
        expect(invoice.success ? undefined : invoice.errors[0].code).toBe(
            'CART_BUYER_TAX_CODE_REQUIRED'
        );
    });

    it('does not ask for it when the shop’s settings do not', async () => {
        await seedInvoicingSetting({
            consumerInvoicePolicy: 'always',
            askedIds: [],
            createdAt: new Date(Date.now() + 60_000)
        });

        const result = await checkOutFrom('IT');

        expect(result.success).toBe(true);
    });
});
