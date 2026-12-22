/**
 * @module
 * `GET /orders/{id}` — the VAT fields on the response: every order carries a full VAT breakdown, on
 * every line and at the order level. The invoice document's own VAT table is `invoicing`'s own —
 * see `src/modules/invoicing/tests/unit/emails.test.ts`.
 */
import '@tests/contract';
import { setupTestDb } from '@tests/setup-test-db';
import { api, authenticateAs } from '@tests/http';
import { callerContextAs } from '@tests/callers';
import { asSuccess } from '@tests/response';
import { createProduct } from '@modules/products/tests/factories';
import { addRate, dayFromToday, seedStartingRules } from '@modules/tax-rules/tests/factories';
import { startOfShopDay } from '@modules/shop';
import { createOrder, orderRepository, toOrderItem } from '@modules/orders/tests/factories';
import { orderService } from '../../services';

setupTestDb();

/** A shipped item that costs nothing, so the shipping has no line with a value to follow. */
const freeSample = () => createProduct({ price: '0.00' });

/** A line frozen with a real VAT rate — what `freezeOrderLines` produces at real checkout time. */
const taxedLine = (productId: string, price: string, taxRate: number) => ({
    product: { id: productId, title: 'Taxed Product', price, taxRate },
    quantity: 2
});

describe('GET /orders/{id} — the VAT fields on the response', () => {
    it('publishes netTotal/taxTotal and every line tax field', async () => {
        const { bearer, user } = await authenticateAs('admin');
        const product = await createProduct();
        const order = await createOrder(user, [taxedLine(String(product._id), '19.90', 0.22)]);

        const response = await api()
            .get(`/orders/${String(order._id)}`)
            .set('Authorization', bearer);

        expect(response.status).toBe(200);
        expect(response.body.items[0].product.taxRate).toBe(0.22);
        expect(response.body.items[0].taxAmount).toBe('7.18');
        expect(response.body.items[0].netAmount).toBe('32.62');
        expect(response.body.netTotal).toBe('32.62');
        expect(response.body.taxTotal).toBe('7.18');
    });

    it('publishes an exempt line’s category and no reason, which stays stored on the order', async () => {
        await seedStartingRules();
        const { bearer, user } = await authenticateAs('admin');
        const course = await createProduct({
            price: '40.00',
            taxClass: 'zero',
            vatCategory: 'E',
            vatExemptionReason: 'art_10'
        });
        const order = await createOrder(user, [toOrderItem(course, 1)]);

        const response = await api()
            .get(`/orders/${String(order._id)}`)
            .set('Authorization', bearer);

        expect(response.status).toBe(200);
        const { product } = response.body.items[0];
        expect(product.vatCategory).toBe('E');
        for (const hidden of ['taxClass', 'vatExemptionReason', 'naturaCode', 'legalReference'])
            expect(product).not.toHaveProperty(hidden);
        expect(response.body.taxSummary.map((row: { category: string }) => row.category)).toEqual([
            'E'
        ]);
        const reloaded = await orderRepository.findById(String(order._id));
        const stored = reloaded?.items[0].product;
        expect(stored).toMatchObject({
            vatExemptionReason: 'art_10',
            naturaCode: 'N4',
            legalReference: 'art. 10 DPR 633/72'
        });
    });

    /**
     * With every shipped item free, the shipping is a service of its own at the standard rate the
     * order froze: its VAT lands in that rate's row and in the shipping split.
     */
    it('puts the VAT of shipping on a free-only order in the standard row, at the frozen rate', async () => {
        const { bearer, user } = await authenticateAs('admin');
        const sample = await freeSample();
        const order = await createOrder(user, [toOrderItem(sample, 1)], {
            shippingCost: '5.00',
            standardTaxRate: 0.22
        });

        const response = await api()
            .get(`/orders/${String(order._id)}`)
            .set('Authorization', bearer);

        expect(response.status).toBe(200);
        expect(response.body.taxTotal).toBe('0.90');
        expect(response.body.shippingTaxAmount).toBe('0.90');
        expect(response.body.taxSummary).toEqual([
            { category: 'S', rate: 0.22, netAmount: '4.10', taxAmount: '0.90', grossAmount: '5.00' }
        ]);
        // The frozen rate only feeds the breakdown; it is not a field of the contract.
        expect(response.body).not.toHaveProperty('standardTaxRate');
    });

    it('keeps the figures of that order when a later standard rate is added', async () => {
        const { bearer, user } = await authenticateAs('admin');
        const sample = await freeSample();
        const order = await createOrder(user, [toOrderItem(sample, 1)], {
            shippingCost: '5.00',
            standardTaxRate: 0.22
        });
        await addRate({
            taxClass: 'standard',
            rate: 0.25,
            validFrom: startOfShopDay(dayFromToday(1))
        });
        await addRate({ taxClass: 'standard', rate: 0.3 });

        const response = await api()
            .get(`/orders/${String(order._id)}`)
            .set('Authorization', bearer);

        expect(response.body.shippingTaxAmount).toBe('0.90');
        expect(response.body.taxSummary).toEqual([
            { category: 'S', rate: 0.22, netAmount: '4.10', taxAmount: '0.90', grossAmount: '5.00' }
        ]);
    });

    it('stores the standard rate in force today on an order placed at checkout time', async () => {
        const { user } = await authenticateAs('admin');
        await addRate({ taxClass: 'standard', rate: 0.25 });
        const product = await createProduct({ onHand: 5 });

        const placed = await orderService.create(
            String(user._id),
            user.email,
            [{ productId: String(product._id), quantity: 1 }],
            callerContextAs('admin')
        );
        const orderId = String(asSuccess(placed).data._id);

        const stored = await orderRepository.findById(orderId);
        expect(stored?.standardTaxRate).toBe(0.25);
    });
});
