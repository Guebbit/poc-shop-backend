---
source: src/modules/webhooks/secrets.ts
source_sha256: 7a4156f6ab149eff83ab4ccd796c63126b37e8101b132401bd9cbad80c1e37c9
context_sha256: 20b2deae9be1a4d6e1461ebe2c2855832d0c73a2d6b966d66a192f4c36df896f
generated_at: 2026-12-19T12:26:13.088643+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/secrets.ts

## Purpose
Handles encryption at rest for webhook signing secrets and the operations on a subscription's secret "ring": minting, rotating, and dropping secrets. Encryption is delegated to `@infrastructure/security/versioned-secret` (AES-256-GCM under a versioned key ring). A plaintext secret exists only when it is minted and returned, and during a single delivery attempt that signs with it. It is never stored in `WebhookSubscriptionDocument.secrets`.

## Key elements
- `ringSecretBinding(entryId)`: returns the `SecretBinding`. Its purpose is `webhook-secret` and its AAD is `webhooks:secrets.ciphertext:<entryId>`. Re-encryption jobs also rewrap under this binding.
- `encryptRingSecret(plaintext, entryId)`: encrypts a secret using the webhook key ring from `getWebhookEncryptionKeyRing()`.
- `decryptRingSecret(stored, entryId)`: decrypts a stored secret. It throws on a malformed format, a wrong key, a tag mismatch, or a key version the deployment no longer holds.
- `mintRingSecret()`: generates a `whsec_` + base64 secret from 32 random bytes and a UUID entry id. It returns `{ entry, plaintext }`, where `entry` has `id`, `ciphertext` and `createdAt`. The caller hands back the plaintext only once.
- `liveRingEntries(ring, now?)`: returns the entries still in force. The newest entry never expires. An older entry stops counting once its successor has been live for the overlap window (`getWebhookSecretOverlapMs()`, from `NODE_WEBHOOK_SECRET_OVERLAP_HOURS`).
- `retiringRingSecrets(ring, now?)`: returns `{ id, retiresAt }` for live, superseded entries. `retiresAt` is the successor's `createdAt` plus the overlap window.
- `activeRingSecrets(ring, now?)`: decrypts every live entry, oldest first. Delivery attempts sign with these.
- `removeRingSecret(ring, id)`: returns the ring without the given entry. This is the second half of a rotation.

## Relationships
- `src/modules/webhooks/config.ts`: supplies `getWebhookEncryptionKeyRing` and `getWebhookSecretOverlapMs`.
- `src/infrastructure/security/versioned-secret.ts`: supplies `encryptVersionedSecret`, `decryptVersionedSecret` and the `SecretBinding` type.
- `src/modules/webhooks/model.ts`: defines the `WebhookSecretRingEntry` type.
- `src/modules/webhooks/services/reencrypt.ts`: rewraps ring secrets under `ringSecretBinding`.
- `src/modules/webhooks/services/attempt.ts`: signs a delivery attempt with the secrets from `activeRingSecrets`.
- `src/modules/webhooks/services/subscriptions.ts` and `src/modules/webhooks/services/actions.ts`: the other service modules that sit next to this file in the graph. The file itself does not show which of its exports they call, but minting, rotating and dropping secrets are the ring operations it provides.
- Tests: `src/modules/webhooks/tests/unit/secrets.test.ts` covers this file directly. The integration tests under `src/modules/webhooks/tests/integration/` and `scenarios/webhooks.ts` exercise it through the delivery, re-encryption and subscription flows.

## Notes
- The ring is stored oldest first, and the order is kept. `webhook-signature` therefore lists the newest signature last, so a consumer sees the secret about to retire first.
- The AAD uses the entry `id`, not the subscription's `_id`, because the subscription has no `_id` when its first secret is minted.
- Expiry is computed at read time from `createdAt` and the overlap window. Nothing is deleted automatically. Expired entries are only skipped when signing, and `removeRingSecret` is what actually drops one.
- The secret format matches what `webhook-signing.ts`'s `decodeSecret` strips and decodes, so Standard Webhooks consumer libraries can verify it.
- The same versioned-secret encryption is shared with TOTP secret encryption elsewhere in the codebase.
