/**
 * @module
 * The invoicing settings: dated, add-only entries; a guest reads what checkout needs and never the
 * stop mark; staff list and add behind `create:InvoicingSetting` and a recent re-authentication.
 */
import '@tests/contract';
import { setupTestDb } from '@tests/setup-test-db';
import { api, authenticateAs, staleBearerFor } from '@tests/http';
import { createAdminUser } from '@modules/users/tests/factories';
import { observePort } from '@tests/ports';
import * as auditPort from '@infrastructure/observability/audit';
import { invoicingSettingRepository } from '../../repository';
import { invoicingAuditActions } from '../../audit';
import { seedInvoicingSetting } from '../factories';

jest.mock('@infrastructure/observability/audit', () =>
    jest.requireActual<typeof import('@tests/ports')>('@tests/ports').auditPortMock()
);

setupTestDb();
afterEach(() => jest.useRealTimers());

/** A valid settings entry. */
const ENTRY = {
    pdfTitle: 'Invoice',
    consumerInvoicePolicy: 'on_request',
    askedIds: ['tax_code'],
    stopMark: '8000.00'
};

describe('GET /invoicing/settings/current', () => {
    it('shows a guest the policy and the asked IDs, never the stop mark', async () => {
        await seedInvoicingSetting({ consumerInvoicePolicy: 'on_request', askedIds: ['tax_code'] });

        const response = await api().get('/invoicing/settings/current');

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            consumerInvoicePolicy: 'on_request',
            askedIds: ['tax_code']
        });
    });

    it('answers the no-invoice default while no entry exists', async () => {
        const response = await api().get('/invoicing/settings/current');

        expect(response.status).toBe(200);
        expect(response.body.consumerInvoicePolicy).toBe('never');
    });
});

describe('POST /invoicing/settings', () => {
    it('adds an entry, answers 201 with its Location, and the newest entry is the one in force', async () => {
        await seedInvoicingSetting();
        const { bearer } = await authenticateAs('admin');

        const created = await api()
            .post('/invoicing/settings')
            .set('Authorization', bearer)
            .send(ENTRY);
        const current = await api().get('/invoicing/settings/current');
        const list = await api().get('/invoicing/settings').set('Authorization', bearer);

        expect(created.status).toBe(201);
        expect(created.headers.location).toBe('/invoicing/settings');
        expect(current.body.consumerInvoicePolicy).toBe('on_request');
        expect(list.body.items).toHaveLength(2);
        expect(list.body.items[0].stopMark).toBe('8000.00');
    });

    it('writes one audit row naming the entry and the policy', async () => {
        const auditSpy = observePort(auditPort.emitAuditEvent);
        const { bearer } = await authenticateAs('admin');

        const created = await api()
            .post('/invoicing/settings')
            .set('Authorization', bearer)
            .send(ENTRY);

        const rows = auditSpy.mock.calls
            .map(([entry]) => entry)
            .filter(
                (entry) => entry.action === invoicingAuditActions.ADMIN_INVOICING_SETTING_CREATED
            );
        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({
            outcome: 'success',
            targetType: 'invoicing_setting',
            targetId: created.body.id
        });
    });

    it('answers a stale session 401 REAUTH_REQUIRED and adds no entry', async () => {
        const admin = await createAdminUser();
        const bearer = await staleBearerFor(admin, 'critical');

        const response = await api()
            .post('/invoicing/settings')
            .set('Authorization', bearer)
            .send(ENTRY);

        expect(response.status).toBe(401);
        expect(response.body.errors[0].code).toBe('REAUTH_REQUIRED');
        expect(await invoicingSettingRepository.isEmpty()).toBe(true);
    });

    it('keeps the list and the add away from a buyer', async () => {
        const { bearer } = await authenticateAs('user');

        const list = await api().get('/invoicing/settings').set('Authorization', bearer);
        const add = await api()
            .post('/invoicing/settings')
            .set('Authorization', bearer)
            .send(ENTRY);

        expect([list.status, add.status]).toEqual([403, 403]);
    });
});
