// requires-module: cart, api-keys
/**
 * @module
 * An api key cannot be minted with `checkout:Cart`, even by a minter who holds it: a key is checked
 * as a guest at use, so the rule would be dropped silently and a shop program has no basket.
 * `cart` and `api-keys` do not depend on each other, so the flow is the system's.
 */

import { setupTestDb } from '@tests/setup-test-db';
import { TEST_TENANT_ID } from '@tests/callers';
import type { TenantCallerContext } from '@types';
import { heldRules } from '@kernel/ability';
import { keysInScope } from '@kernel/permissions';
import { userRepository } from '@modules/users/tests/factories';
import { mint } from '@modules/api-keys/services/api-keys';
import { apiKeyRepository } from '@modules/api-keys/repository';

setupTestDb();

describe('checkout:Cart is not for api keys', () => {
    it('refuses to mint it for a minter who holds it, and stores no key', async () => {
        const user = await userRepository.create({
            email: 'checkout-minter@example.com',
            username: 'checkout-minter'
        });
        const context: TenantCallerContext = {
            caller: {
                id: String(user._id),
                tenantId: TEST_TENANT_ID,
                scope: 'tenant',
                permissions: keysInScope('admin', 'tenant', 'customer'),
                unrestricted: false,
                system: false
            },
            analyticsConsent: false
        };
        // Without this the refusal below could be for a rule the minter lacks, which proves nothing.
        expect(heldRules(context.caller).has('checkout:Cart')).toBe(true);

        const result = await mint(
            {
                name: 'basket program',
                permissions: ['checkout:Cart'],
                expiresAt: new Date(Date.now() + 7 * 24 * 3_600_000).toISOString()
            },
            context
        );

        expect(result.success).toBe(false);
        if (result.success) throw new Error('unreachable — asserted above');
        expect(result.status).toBe(422);
        expect(result.errors[0]).toMatchObject({
            code: 'VALIDATION_ERROR',
            details: { permissions: ['checkout:Cart'] }
        });
        await expect(apiKeyRepository.count({})).resolves.toBe(0);
    });
});
