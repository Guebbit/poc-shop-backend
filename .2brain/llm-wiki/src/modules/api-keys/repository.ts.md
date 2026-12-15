---
source: src/modules/api-keys/repository.ts
source_sha256: 745f78ccce1121cffcfe073f3156b0715ddacf0e000980f0ea15583530ef94b1
context_sha256: 89af918eafa6ac56afe22d75629672ed96aa1e7202fe0c1e140f184da57db929
generated_at: 2026-12-14T12:09:08.059237+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/repository.ts

## Purpose
Data-access layer for the `apikeys` collection. It wraps the shared `createRepository` factory's CRUD and adds API-key-specific queries the factory has no shape for. The main one is the credential-resolve lookup, which filters revoked and expired rows in the query itself.

## Key elements
- `StoredApiKey`: the wire `ApiKey` type without `status` and `actions`. `status` depends on another collection (whether the minter can still sign in), so `src/modules/api-keys/services/api-keys.ts` adds it after the read.
- `base`: `createRepository` over `apiKeyModel`, using `applyApiKeyTransform`. The only sortable fields are `createdAt`, `expiresAt` and `lastUsedAt`, and there is no free-text search.
- `findActiveByPrefix(publicPrefix)`: returns one credential that is not revoked (`revokedAt: null`) and is either non-expiring or expires in the future, or `null`. A revoked or expired key therefore fails lookup the same way a never-minted one does.
- `findAnyByPrefix(publicPrefix)`: finds the credential in any state. It is only for explaining why an active lookup missed, and must not be used to authenticate.
- `touchLastUsed(id)`: sets `lastUsedAt` to now. The resolver calls it fire-and-forget and never awaits it, and it always writes.
- `deleteByUserId(userId, session?)`: deletes every key minted by that user, optionally inside a Mongo `ClientSession`. It is for hard account deletion.
- `findActiveByMinter(userId)`: returns the user's live keys, meaning not revoked. Expired keys are excluded.
- `revokeMany(ids, at)`: sets `revokedAt` only on rows that are still unrevoked, so the first revocation time is kept. It returns the number of rows modified.
- `mintersOf(ids)`: returns a `Map` of credential id to `createdByUserId`. It exists because the wire shape omits that field.
- `apiKeyRepository`: the exported object, which spreads `base` and adds the methods above. It has an explicit type annotation to avoid TS7056, as in `src/modules/webhooks/repository.ts`.

## Relationships
- Built on `src/infrastructure/persistence/create-repository.ts` for the `Repository` type and the base CRUD.
- Uses `apiKeyModel`, `applyApiKeyTransform` and `ApiKeyDocument` from `src/modules/api-keys/model.ts`. It uses the `ApiKey` type from `src/types/index.ts`.
- The sibling files in `src/modules/api-keys/services/` (`api-keys.ts`, `actions.ts`, `resolver.ts`) and `src/modules/api-keys/presenter.ts` are neighbors in the dependency graph. Per the comments, `src/modules/api-keys/services/api-keys.ts` adds `status` to rows, and the resolver uses the prefix lookups and `touchLastUsed`.
- It is exercised by the integration tests under `src/modules/api-keys/tests/integration/` and by `tests/integration/security-events.test.ts`.

## Notes
- `revokedAt: null` matches both an explicit null and a missing field, so rows that were never revoked match without an `$exists` clause.
- `createdByUserId` is stored as a plain string and is never converted with `toObjectId`, so it is matched as-is.
- `findActiveByPrefix` and `findActiveByMinter` use the same `$or` expiry check, evaluated against `new Date()` at call time.
