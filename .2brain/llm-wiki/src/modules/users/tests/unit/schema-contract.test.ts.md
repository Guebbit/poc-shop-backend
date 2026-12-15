---
source: src/modules/users/tests/unit/schema-contract.test.ts
source_sha256: ada4e3ca22139c7a66b7bf10ff0278207945c3eb9f3766ca3db17a983cde3be9
context_sha256: 591415e64128106129d28ec107368ff1e3b6c6cf3b2f6c1b51b37a46492a2864
generated_at: 2026-12-14T14:48:56.844279+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/unit/schema-contract.test.ts

## Purpose
Unit tests pinning the contract of the Mongoose `userSchema`, described in the file as the most security-sensitive schema in the codebase. They check required fields, defaults, credential-hiding layers, OAuth identity sub-schema, index definitions, and the `pre('save')` password-hashing hook. The tests inspect the schema definition directly and need no database.

## Key elements
- **`describe('userSchema — what a user must carry')`**: asserts that only `email` and `username` are required (no password, since OAuth-only signups have none). It exercises the compiled email `match` regex, including that it is anchored so display names, trailing or leading whitespace, comma-separated or newline-injected addresses are rejected. It also checks defaults: `active: true`, `verifiedAt: null`, `locale` from `NODE_DEFAULT_LOCALE` (falling back to `'en'`), no `imageUrl` default, `deletedAt` typed as `Date` with no default, and `timestamps: true`.
- **Locale override test (`it.each`)**: sets the environment, reloads `@modules/users/model` inside `jest.isolateModulesAsync`, and checks that the configured value wins over the fallback. Defaults are captured at module load, which is why the reload is needed.
- **`describe('…the credentials never load by accident')`**: checks the two layers hiding secrets. `password` has `select: false`. `applyUserTransform` strips `password` and `oauthAccounts` while still renaming `_id` to `id`. A JSON round trip of the serialized user must not contain the hash string.
- **`describe('…a linked OAuth identity')`**: `oauthAccounts` entries require `connectedAt`, `provider` and `providerId`. The list is `select: false` and defaults to `[]`.
- **`describe('…indexes')`**: asserts exactly four indexes: `users_email`, `users_oauth_identity`, `users_pending_email` and `users_purge_at`. It also asserts their options: unique on the first three, with partial filter expressions on the last three.
- **`preSaveHook()`**: a local helper that digs into `schema.s.hooks._pres` and returns the single pre-save hook whose source contains `isModified('password')`. It throws a descriptive error if the count is not exactly one.
- **`describe('…the pre-save password hook')`**: calls the hook against a plain stub document. The first case checks that a modified password becomes a `$argon2id$` hash that `verifyPassword` accepts. The next case, "leaves an untouched password alone", is cut off in the source I was given.

## Relationships
- **`@modules/users/model`**: provides `userSchema` and `applyUserTransform`, the subjects under test. It is also re-imported in isolation for the locale test.
- **`@modules/users/factories`**: supplies `PLAIN_PASSWORD` for the hook tests.
- **`../../password-hash`**: `hashPassword` and `verifyPassword`. The tests use `verifyPassword` to confirm the hook's output.
- **`@tests/schema`** (`tests/support/schema.ts`): introspection helpers (`defaultOf`, `indexOptionSpecs`, `indexSpecs`, `optionsOf`, `pathOptions`, `requiredPaths`, `subSchema`, `typeOf`).
- **`@tests/stub`** (`tests/support/stub.ts`): `asStub` casts the schema to reach Mongoose's private hook storage.
- **`@tests/environment`** (`tests/support/environment.ts`): `setEnvironment` changes env vars for the locale reload test.
- **`@infrastructure/config/store`** (`src/infrastructure/config/store.ts`): `currentEnvironment()` supplies the expected locale default.

## Notes
- `preSaveHook` selects the hook by matching its source text, because Mongoose registers its own internal pre-save hooks first. Taking `[0]` would grab an internal hook that fails on a plain object.
- The hook lookup depends on Mongoose's private `s.hooks._pres` storage. If Mongoose moves it, the test fails loudly instead of skipping silently.
- The default locale test alone cannot tell a correct `??` from a broken one, because this checkout's env values equal the hardcoded fallbacks. The `it.each` reload test covers that gap.
- Hook tests use a stub document with a `jest.fn()` `isModified`, not a real Mongoose document.
