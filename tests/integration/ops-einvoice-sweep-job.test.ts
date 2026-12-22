/**
 * @module
 * The e-invoice sweep driven the way `npm run job` drives it: it sends what the network has not
 * had yet, and a run in which a send failed ends failed, so the run-job red streak alerts.
 */

import '@tests/contract';
import { setupTestDb } from '@tests/setup-test-db';
import { setEnvironment } from '@tests/environment';
import { markPaid } from '@modules/orders/friends/payments';
import { createProduct } from '@modules/products/tests/factories';
import { createOrder, toOrderItem } from '@modules/orders/tests/factories';
import { seedStartingRates } from '@modules/tax-rules/tests/factories';
import { buyer, seedInvoicingSetting, waitForInvoice } from '@modules/invoicing/tests/factories';
import { invoicingRepository } from '@modules/invoicing/repository';
import { invoicingJobs } from '@modules/invoicing/jobs';
import { resolveEInvoicingProvider } from '@modules/invoicing/providers';
import { resetFakeEInvoice } from '@scenarios/support/doubles/invoicing/fake';
import { resetDomainEvents } from '@kernel/events';
import { prepareJob, runJobWork } from '../../scripts/ops/prepare-job';

setupTestDb();
beforeEach(seedStartingRates);
beforeEach(seedInvoicingSetting);
afterEach(() => {
    resetFakeEInvoice();
    resetDomainEvents();
    jest.restoreAllMocks();
});

/**
 * The e-invoice sweep, as declared.
 * @throws {Error} when the job is not declared
 */
const sweepEinvoices = () => {
    const job = invoicingJobs.find(({ name }) => name === 'sweep:einvoices');
    if (!job) throw new Error('sweep:einvoices is not declared');
    return job;
};

/** A paid, invoiced order under the double network, with nothing sent yet. */
const pendingInvoice = async () => {
    // The job boots like the app: the listener that freezes the invoice is subscribed.
    await prepareJob();
    setEnvironment({ NODE_EINVOICING_PROVIDER: 'fake' });
    const user = await buyer();
    const lamp = await createProduct({ price: '25.00' });
    const order = await createOrder(user, [toOrderItem(lamp, 1)]);
    const orderId = String(order._id);
    await markPaid(orderId, undefined, new Date());
    await waitForInvoice(orderId);
    return orderId;
};

/** The e-invoice state of the order's invoice. */
const transmissionOf = (orderId: string) =>
    invoicingRepository.findInvoiceByOrderId(orderId).then((invoice) => invoice?.transmission);

describe('the e-invoice sweep run through the job runner', () => {
    it('sends a pending invoice and ends clean', async () => {
        const orderId = await pendingInvoice();

        await runJobWork(sweepEinvoices());

        const transmission = await transmissionOf(orderId);
        expect(transmission?.status).toBe('accepted');
    });

    it('ends failed when a send could not be made, and leaves the invoice pending for the next run', async () => {
        const orderId = await pendingInvoice();
        jest.spyOn(resolveEInvoicingProvider(), 'send').mockRejectedValue(
            new Error('network down')
        );

        await expect(runJobWork(sweepEinvoices())).rejects.toThrow(
            '1 of 1 e-invoices could not be sent or checked.'
        );

        const transmission = await transmissionOf(orderId);
        expect(transmission?.status).toBe('pending');
    });
});
