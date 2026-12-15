---
source: src/modules/webhooks/tests/integration/reencrypt.test.ts
source_sha256: c55bd39e3a8d45f88f31cd3366b927fe58893c5e49ff76c57849225dab81e692
context_sha256: 3a7a5911c5cbafdc4b62200ca6d4a39a8ce7f41039be00ce1847eba4711d884f
generated_at: 2026-12-14T15:00:01.698586+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/integration/reencrypt.test.ts

## Purpose
Integration test for the webhooks module's `reencrypt` walk. It checks that after a webhook-secret key rotation, a ring secret still stamped with the old key's label is rewritten under the new key's label and still decrypts under its entry id. The stored secret is read raw, below the repository's own decrypt, so the stamped key version can be inspected.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `ROTATED_WEBHOOK_KEY`: a comma-separated key ring simulating a deployment mid-rotation. The new key comes first, followed by the worker's own test key (`test-webhook-secret-encryption-key`).
- `NEW_KEY`: the first entry of `parseVersionedKeyRing(ROTATED_WEBHOOK_KEY)`. Its `version` is the label expected on the rewritten secret.
- Single test, "moves a ring secret to the new key and it still decrypts under its entry id":
  1. Creates a user with `createUser()`.
  2. Creates a subscription for `https://example.com/hook` with `eventTypes: ['*']`, called as `callerAs('admin')`, with `analyticsConsent: false`. Only an admin can create a `*` stream.
  3. Runs `webhooksModule.reencrypt(false)` inside `withEnvironmentOverrides` with `NODE_WEBHOOK_SECRET_ENCRYPTION_KEY` set to the rotated ring.
  4. Asserts `report.rewritten` is `1`.
  5. Reads the raw document through `webhookSubscriptionModel.collection.findOne({})`.
  6. Asserts `keyVersionOf(entry.ciphertext)` equals `NEW_KEY.version`.
  7. Asserts `decryptRingSecret(entry.ciphertext, entry.id)` matches `/^whsec_/`.

## Relationships
- `src/modules/webhooks/module.ts`: provides the default export `webhooksModule`, whose `reencrypt` is the function under test.
- `src/modules/webhooks/services/subscriptions.ts`: `create` seeds a subscription with a secret.
- `src/modules/webhooks/model.ts`: `webhookSubscriptionModel`, whose `collection` gives raw access to the stored `secrets` entries.
- `src/modules/webhooks/secrets.ts`: `decryptRingSecret` confirms the rewritten ciphertext still decrypts with its entry id.
- `src/infrastructure/security/versioned-secret.ts`: `parseVersionedKeyRing` and `keyVersionOf` identify the new key label and the label stamped on the ciphertext.
- `src/modules/users/tests/factories.ts`: `createUser`.
- `tests/support/setup-test-db.ts`: `setupTestDb`, the DB lifecycle.
- `tests/support/callers.ts`: `callerAs`.
- `tests/support/response.ts`: `asSuccess`, which unwraps the create result.
- `tests/support/environment.ts`: `withEnvironmentOverrides`, which sets the env var for the test's duration.

## Notes
- The test passes `false` to `reencrypt`. The file doesn't say what the argument means, so check `src/modules/webhooks/module.ts` before relying on it.
- The assertions on the raw document are deliberate. Going through the repository would decrypt the secret and hide the stamped version.
