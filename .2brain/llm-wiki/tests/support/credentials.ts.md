---
source: tests/support/credentials.ts
source_sha256: 6b64ba057c0074b5baf8818ceea39dd653026206f402474750610aedc02cb4b8
context_sha256: 04b2a78e0c637016ff0bfc39a04278207d40452986be1c7b38ec5f193d364870
generated_at: 2026-12-14T15:59:41.631526+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/credentials.ts

## Purpose
Test-support helpers that produce and resolve a real `sk_...` API-key credential for tests that drive the mounted request chain. Credentials go through the real `mint` service rather than a fixture, so the secret is one `resolveCredential` will actually recognise, and the minter must genuinely hold the requested keys (`mint` refuses a superset).

## Key elements
- `credentialHolding(permissions: string[]): Promise<string>`: creates a verified admin user, arms an authenticator for them, builds a tenant-scoped caller context carrying `permissions`, and calls `mint` (name `'partner integration'`, expiry 7 days out). It returns the plaintext secret for an `Authorization: Bearer` header. It throws `'mint failed in test setup'` if the mint fails or returns no data.
- `credentialOf(secret): Promise<ResolvedCredential | undefined>`: runs `resolveCredential` and unwraps the `{ ok }` branch, returning `undefined` when the credential was refused. Use it for tests that assert on the resolved caller.

## Relationships
- `@modules/api-keys/services/api-keys`: supplies `mint`, used to create the credential.
- `@kernel/authentication`: supplies `resolveCredential` and the `ResolvedCredential` type, used by `credentialOf`.
- `@kernel/access/tenant`: supplies `DEPLOYMENT_TENANT_ID`, used as the caller's `tenantId`.
- `@modules/users/tests/factories`: `createUser` creates the admin minter.
- `./authenticator`: `armAuthenticator` arms an authenticator app for the minter.
- `@domain-primitives/time`: `DAY_MS`, used to compute the expiry.
- `@types`: `TenantCallerContext` types the minting context.
- Consumers include the API-key integration tests (`api-keys`, `global-limit-refund`, `revoked-by-account`, `revoked-by-authenticator-removal`, `sessions-revoked-outbox`), `products/.../api-key-reads`, and the audit-logs, locales and users contract tests.

## Notes
- The caller's `tenantId` must be `DEPLOYMENT_TENANT_ID`, not `TEST_TENANT_ID`. `createUser` writes the minter's membership under the former, and `resolveCredential` re-reads what the minter holds now instead of trusting the snapshot. With the wrong tenant, minting succeeds but the credential resolves to no permissions. That reads as a 403 and looks like a guard bug.
- The minter's staff role counts only while an authenticator app is armed, as with a session, so `armAuthenticator` is required.
- The minter is an admin, so any declared permission key can be minted.
