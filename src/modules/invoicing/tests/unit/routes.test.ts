/**
 * @module
 * The invoicing route table — mounted at `/orders`, shared with `orders`' own router (see
 * `../../module.ts` and `orders/tests/unit/routes.test.ts`).
 */
import { routeSignatures, guardsOn, chainOf } from '@tests/routes';

jest.mock('@infrastructure/http/middlewares/rate-limit', () =>
    jest.requireActual<typeof import('@tests/routes')>('@tests/routes').securityMock()
);

import { router } from '@modules/invoicing/routes';

describe('invoicing routes — what is mounted', () => {
    it('mounts the downloads, the staff writes and the documents reads', () => {
        expect(routeSignatures(router)).toEqual([
            'GET /:id/invoice',
            'GET /:id/credit-notes',
            'GET /:id/credit-notes/:creditNoteId',
            'GET /:id/debit-notes',
            'GET /:id/debit-notes/:debitNoteId',
            'POST /:id/credit-notes',
            'POST /:id/credit-notes/:creditNoteId/reverse',
            'POST /:id/invoice/line-category',
            'GET /:id/documents',
            'GET /:id/documents/:documentId',
            'POST /:id/documents/:documentId/send'
        ]);
    });
});

/** The reads any logged-in caller may make, scoped to their own order in the controller. */
const READS = [
    'GET /:id/invoice',
    'GET /:id/credit-notes',
    'GET /:id/credit-notes/:creditNoteId',
    'GET /:id/debit-notes',
    'GET /:id/debit-notes/:debitNoteId'
];

describe('invoicing routes — authorization', () => {
    it.each(READS)('%s requires a logged-in caller', (signature) => {
        expect(guardsOn(router, signature)).toContain('isAuth');
    });

    it.each(READS)(
        '%s is readable by any logged-in caller, scoped in the controller',
        (signature) => {
            expect(guardsOn(router, signature)).not.toContain('requirePermissionGuard');
        }
    );

    it('reverses a credit note behind create:CreditNote and an idempotency key', () => {
        const chain = chainOf(router, 'POST /:id/credit-notes/:creditNoteId/reverse');

        expect(chain).toContain('requirePermissionGuard');
        expect(chain).toContain('idempotencyKey');
    });
});

describe('invoicing routes — rate limiting', () => {
    it.each([
        'GET /:id/invoice',
        'GET /:id/credit-notes/:creditNoteId',
        'GET /:id/debit-notes/:debitNoteId'
    ])('budgets the render of %s under the same namespace', (signature) => {
        expect(chainOf(router, signature)).toContain('invoicing-render');
    });

    it.each(['GET /:id/credit-notes', 'GET /:id/debit-notes'])(
        'does not budget %s — it renders nothing',
        (signature) => {
            expect(chainOf(router, signature)).not.toContain('invoicing-render');
        }
    );
});
