---
source: src/modules/api-keys/model.ts
source_sha256: c238d8d2d7a86c6dfbd2c2e382973160ea720ef1140ea0123ed99d39758cff6c
context_sha256: 2338a7c3b78f43e4a74e7539e40d139229ea0a3cd6415a41234a3d94543dcd96
generated_at: 2026-12-14T12:08:08.135125+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/model.ts

## Purpose
Defines the Mongoose model for the single collection this module owns, `apikeys`. It holds one document per minted machine-to-machine credential. The secret is never stored. Only `hash`, a sha256 digest (see `./credentials`), is persisted, so a database leak alone can't forge a credential.

## Key elements
- `ApiKeyDocument`: document interface with `tenant`, `name`, `publicPrefix`, `hash`, `permissions`, `createdByUserId`, `expiresAt`, optional `lastUsedAt` and `revokedAt`, and timestamps.
- `ApiKeyModel`: the `Model<ApiKeyDocument>` type.
- `apiKeySchema`: the schema, with `timestamps: true`.
  - `tenant` is required, lowercased and trimmed.
  - `publicPrefix` is required and `unique`.
  - `permissions` is a `[String]` that must be non-empty (custom validator).
  - `expiresAt` is required.
- Index on `{ tenant: 1, createdAt: -1 }`, which serves the admin list ("this tenant's credentials, newest first").
- `applyApiKeyTransform`: the result of `applySerialization(apiKeySchema, { omit: ['tenant', 'hash', 'createdByUserId'] })`. It maps `_id` to `id` and strips those fields from the wire shape.
- `apiKeyModel`: the compiled model, registered as `ApiKey`, with collection name `apikeys`.

## Relationships
- Uses `applySerialization` from `src/infrastructure/persistence/serialize.ts` to build the wire-shape transform.
- Its neighbors in `src/modules/api-keys/` (`index.ts`, `presenter.ts`, `repository.ts`, `src/modules/api-keys/services/api-keys.ts`, `src/modules/api-keys/services/resolver.ts`) are expected to build on this model, schema and types. This file only shows what it exports, not how they use it.
- `src/modules/api-keys/tests/unit/schema-contract.test.ts` and `src/modules/api-keys/tests/integration/activity.test.ts` are related tests. The file doesn't show what they check.

## Notes
- `publicPrefix` uniqueness is a database constraint. Its comment says two credentials sharing a prefix would make `findActiveByPrefix` ambiguous about which hash to verify.
- `hash`, `tenant` and `createdByUserId` are deliberately omitted from serialized output. `tenant` is implicit in who is asking, `hash` must never leave the module, and `createdByUserId` is carried by the audit trail as `actorUserId`.
- The comments say every credential expires. `expiresAt` is required at mint, and the service keeps it between now and a year ahead. The schema itself enforces only that it is required.
- The `tenant` field follows the same convention as `src/modules/webhooks/model.ts`.
- Background reference: `docs/reference/data.md#the-two-halves`.
