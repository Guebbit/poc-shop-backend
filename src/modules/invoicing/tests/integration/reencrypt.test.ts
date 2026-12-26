/**
 * @module
 * The manifest's `reencrypt` walk: the buyer address frozen on an invoice, a credit note and a debit
 * note moves from the old PII key to the new one, and still decrypts under the document's own id.
 */

import { setupTestDb } from '@tests/setup-test-db';
import { registerModules } from '@kernel/registry';
import { resetDomainEvents } from '@kernel/events';
import usersModule from '@modules/users/module';
import productsModule from '@modules/products/module';
import inventoryModule from '@modules/inventory/module';
import ordersModule from '@modules/orders/module';
import invoicingModule from '@modules/invoicing/module';
import { markPaid } from '@modules/orders/friends/payments';
import { createProduct } from '@modules/products/tests/factories';
import { createUser } from '@modules/users/tests/factories';
import { createOrder, toOrderItem } from '@modules/orders/tests/factories';
import { callerContextAs } from '@tests/callers';
import { debitNoteModel, invoiceModel } from '../../model';
import { decryptInvoiceParty } from '../../pii';
import { withEnvironmentOverrides } from '@tests/environment';
import { keyVersionOf, parseVersionedKeyRing } from '@infrastructure/security/versioned-secret';
import { issueCreditByHand } from '../../services/credit-by-hand';
import { reverseCreditNote } from '../../services/reverse-credit-note';
import { waitForInvoice } from '../factories';
import { seedInvoicingSetting } from '@modules/invoicing/tests/factories';

setupTestDb();
beforeEach(seedInvoicingSetting);

beforeEach(() => {
    registerModules([usersModule, productsModule, inventoryModule, ordersModule, invoicingModule]);
});

afterEach(() => resetDomainEvents());

describe('invoicing reencrypt', () => {
    it('moves the buyer address to the newest key, and a second run changes nothing', async () => {
        const user = await createUser();
        const product = await createProduct({ price: '10.00' });
        const order = await createOrder(user, [toOrderItem(product, 1)], {
            billingAddress: {
                fullName: 'Ada Lovelace',
                street: '1 Way',
                city: 'London',
                zip: 'W1A 1AA',
                country: 'GB',
                vatNumber: 'GB123456789'
            }
        });
        await markPaid(String(order._id), undefined, new Date());
        const invoice = await waitForInvoice(String(order._id));
        const rotation = 'new-pii-key-material,test-pii-encryption-key';
        const [newKey] = parseVersionedKeyRing(rotation);

        await withEnvironmentOverrides({ NODE_PII_ENCRYPTION_KEY: rotation }, async () => {
            const first = await invoicingModule.reencrypt(false);
            expect(first.rewritten).toBe(6);
            const second = await invoicingModule.reencrypt(false);
            expect(second.rewritten).toBe(0);

            const raw = await invoiceModel.findById(invoice._id).exec();
            expect(keyVersionOf(raw!.billingAddress!.city)).toBe(newKey.version);
            expect(decryptInvoiceParty(raw!.billingAddress!, 'invoice', raw!._id).city).toBe(
                'London'
            );
            expect(decryptInvoiceParty(raw!.billingAddress!, 'invoice', raw!._id).vatNumber).toBe(
                'GB123456789'
            );
        });
    });

    it('moves a debit note’s buyer address too, bound to the debit note’s own id', async () => {
        const user = await createUser();
        const product = await createProduct({ price: '10.00' });
        const order = await createOrder(user, [toOrderItem(product, 1)], {
            billingAddress: {
                fullName: 'Ada Lovelace',
                street: '1 Way',
                city: 'London',
                zip: 'W1A 1AA',
                country: 'GB'
            }
        });
        const orderId = String(order._id);
        await markPaid(orderId, undefined, new Date());
        await waitForInvoice(orderId);
        const admin = callerContextAs('admin');
        const goodwill = await issueCreditByHand(
            orderId,
            { reason: 'Late parcel', goodwillAmount: '2.00' },
            admin
        );
        if (!goodwill.success) throw new Error('the goodwill note was refused');
        await reverseCreditNote(orderId, String(goodwill.data._id), admin);
        const rotation = 'new-pii-key-material,test-pii-encryption-key';
        const [newKey] = parseVersionedKeyRing(rotation);

        await withEnvironmentOverrides({ NODE_PII_ENCRYPTION_KEY: rotation }, async () => {
            // Five address fields on each of the invoice, the credit note and the debit note.
            const report = await invoicingModule.reencrypt(false);
            expect(report.rewritten).toBe(15);

            const debit = await debitNoteModel.findOne({ orderId }).exec();
            expect(keyVersionOf(debit!.billingAddress!.city)).toBe(newKey.version);
            expect(decryptInvoiceParty(debit!.billingAddress!, 'debit-note', debit!._id).city).toBe(
                'London'
            );
        });
    });
});
