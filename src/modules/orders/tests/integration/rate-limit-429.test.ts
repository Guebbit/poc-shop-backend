import express from 'express';
import supertest from 'supertest';
import type { Request, RequestHandler } from 'express';
import type { AuthContext } from '@types';
import { asStub } from '@tests/stub';
import { withReloadedRateLimits } from '@tests/rate-limit-harness';

/**
 * Orders' two budgets, the CSV export (`GET /orders/export`) and the staff note
 * (`POST /orders/{id}/timeline/notes`), refuse with a real 429 once an account has spent them, and
 * spend per ACCOUNT. Built against a trivial handler: the property belongs to the limiter, and
 * the real routes' mount is `tests/unit/routes.test.ts`'s.
 */

/** Stands in for `getAuth` resolving the account named in `x-account`; only `.id` is read by `accountIdOf`. */
const asAccountOfHeader: RequestHandler = (request: Request, _response, next) => {
    request.authContext = asStub<AuthContext>({ id: request.header('x-account') ?? 'anonymous' });
    next();
};

describe.each([
    {
        budget: 'export',
        variable: 'NODE_ORDER_EXPORT_RATE_LIMIT_MAX',
        limiter: (module: typeof import('@modules/orders/rate-limits')) =>
            module.ordersExportLimiter
    },
    {
        budget: 'note',
        variable: 'NODE_ORDER_NOTE_RATE_LIMIT_MAX',
        limiter: (module: typeof import('@modules/orders/rate-limits')) => module.ordersNoteLimiter
    }
])('the $budget budget', ({ variable, limiter }) => {
    it('answers 429 once the account has spent it, and leaves another account its own', async () => {
        const reloaded = await withReloadedRateLimits(
            () => import('@modules/orders/rate-limits'),
            { [variable]: '2' },
            limiter
        );
        const app = express();
        app.use(asAccountOfHeader);
        app.post('/route', reloaded, (_request, response) => {
            response.status(200).json({ success: true });
        });
        const attempt = (account: string) =>
            supertest(app)
                .post('/route')
                .set('x-account', account)
                .then((response) => response.status);

        const statuses: number[] = [];
        for (let index = 0; index < 4; index++) statuses.push(await attempt('one'));

        expect(statuses).toEqual([200, 200, 429, 429]);
        expect(await attempt('two')).toBe(200);
    });
});
