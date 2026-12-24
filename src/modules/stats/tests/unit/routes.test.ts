/**
 * The stats route table. The subject is the guard: every route needs a session, an API key or a
 * personal token, and `read:Stats`, none is public, and none writes — a read that grows a write is a
 * decision somebody must make.
 */

import { routeSignatures, routeTable, guardsOn } from '@tests/routes';

jest.mock('@infrastructure/http/middlewares/rate-limit', () =>
    jest.requireActual<typeof import('@tests/routes')>('@tests/routes').securityMock()
);

import { router } from '@modules/stats/routes';

describe('stats routes', () => {
    it('mounts exactly the documented reads, all GET', () => {
        expect(routeSignatures(router)).toEqual([
            'GET /sales',
            'GET /stamp-duty',
            'GET /products',
            'GET /products/:productId',
            'GET /categories',
            'GET /payments',
            'GET /operations',
            'GET /customers',
            'GET /pipeline'
        ]);
    });

    it.each(routeSignatures(router))(
        '%s admits a session, an api key or a personal token',
        (signature) => {
            expect(guardsOn(router, signature)).toContain('isAuthOrCredential');
        }
    );

    it('guards every route on the one rule', () => {
        expect(
            routeTable(router).map(({ permissions }) =>
                permissions.map(({ action, subject }) => `${action}:${subject}`).join(',')
            )
        ).toEqual(Array.from({ length: 9 }, () => 'read:Stats'));
    });
});
