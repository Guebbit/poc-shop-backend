import express from 'express';
import supertest from 'supertest';
import type { Request, RequestHandler } from 'express';
import type { AuthContext } from '@types';
import { asStub } from '@tests/stub';
import { withReloadedRateLimits } from '@tests/rate-limit-harness';

/**
 * Cart's two budgets, `POST /cart/checkout` and `POST /cart/merge`, refuse with a real 429 once an
 * account has spent them, and spend per ACCOUNT. `tests/unit/routes.test.ts` mocks the limiter and
 * `tests/unit/rate-limits.test.ts` reads the options; only a request through
 * `express-rate-limit` shows the refusal. Built against a trivial handler: the property belongs to
 * the limiter, and the real route's mount is `routes.test.ts`'s.
 */

/** Stands in for `getAuth` resolving the account named in `x-account`; only `.id` is read by `accountIdOf`. */
const asAccountOfHeader: RequestHandler = (request: Request, _response, next) => {
    request.authContext = asStub<AuthContext>({ id: request.header('x-account') ?? 'anonymous' });
    next();
};

describe.each([
    {
        budget: 'checkout',
        variable: 'NODE_CHECKOUT_RATE_LIMIT_MAX',
        limiter: (module: typeof import('@modules/cart/rate-limits')) => module.checkoutLimiter
    },
    {
        budget: 'cart merge',
        variable: 'NODE_CART_MERGE_RATE_LIMIT_MAX',
        limiter: (module: typeof import('@modules/cart/rate-limits')) => module.mergeLimiter
    }
])('the $budget budget', ({ variable, limiter }) => {
    it('answers 429 once the account has spent it, and leaves another account its own', async () => {
        const reloaded = await withReloadedRateLimits(
            () => import('@modules/cart/rate-limits'),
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
