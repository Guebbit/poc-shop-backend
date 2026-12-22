// requires-module: stats
/**
 * @module
 * A real `sk_...` key holding `read:Stats` reads the sales numbers over the real chain, and a key
 * without it is refused. Stats' `dependsOn` has no api-keys, so the key comes from
 * `@tests/credentials`, which mints through the real `api-keys` service, and the flow is the
 * system's.
 *
 * @see docs/understand/security-m2m.md#machine-to-machine-credentials
 */

import { api } from '@tests/http';
import { setupTestDb } from '@tests/setup-test-db';
import { credentialHolding } from '@tests/credentials';

setupTestDb();

/** A period the read accepts. */
const SALES = '/stats/sales?from=2026-03-01&to=2026-03-31';

describe('GET /stats/sales with an api key', () => {
    it('answers 200 with the totals shape for a key holding read:Stats', async () => {
        const secret = await credentialHolding(['read:Stats']);

        const response = await api().get(SALES).set('Authorization', `Bearer ${secret}`);

        expect(response.status).toBe(200);
        expect(response.body).toEqual(
            expect.objectContaining({
                period: expect.any(Object),
                limits: expect.any(Object),
                currencies: expect.any(Array)
            })
        );
    });

    it('answers 403 for a key that does not hold it', async () => {
        const secret = await credentialHolding(['read:User']);

        const response = await api().get(SALES).set('Authorization', `Bearer ${secret}`);

        expect(response.status).toBe(403);
    });
});
