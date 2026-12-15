---
source: src/modules/webhooks/secrets.ts
source_sha256: 7a4156f6ab149eff83ab4ccd796c63126b37e8101b132401bd9cbad80c1e37c9
context_sha256: 20b2deae9be1a4d6e1461ebe2c2855832d0c73a2d6b966d66a192f4c36df896f
generated_at: 2026-12-14T14:55:36.536831+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/secrets.ts

## Purpose
Handles encryption at rest for webhook signing secrets and the operations on a subscription's secret ring: mint, expire, decrypt and drop. Encryption is delegated to `@infrastructure/security/versioned-secret` (AES-256-GCM under a versioned key ring). A plaintext secret exists only when it is minted and returned, and while one delivery attempt signs with it. It is never stored in `WebhookSubscriptionDocument.secrets`.

## Key elements
- `ringSecretBinding(entryId)`: builds the `SecretBinding` with purpose `webhook-secret` and AAD `webhooks:secrets.ciphertext:<entryId>`. A re-encryption job also rewraps under this binding.
- `encryptRingSecret(plaintext, entryId)` / `decryptRingSecret(stored, entryId)`: encrypt and decrypt with the key ring from `getWebhookEncryptionKeyRing()`. Decryption throws on a malformed format, a wrong key, or a bad auth tag (tampering, or a key version the deployment no longer holds).
- `mintRingSecret()`: returns `{ entry, plaintext }`. The entry holds a random UUID `id`, the `ciphertext` and `createdAt`. The plaintext is `whsec_` followed by base64 of 32 random bytes (Standard Webhooks format).
- `liveRingEntries(ring, now?)`: filters the ring (oldest first) to entries still in force. The newest entry never expires. An older entry stays live until its successor's `createdAt` plus the overlap window has passed.
- `retiringRingSecrets(ring, now?)`: for each live, superseded entry, returns `{ id, retiresAt }`, where `retiresAt` is the successor's mint time plus the overlap. The newest entry is not included.
- `activeRingSecrets(ring, now?)`: decrypts every live entry, keeping ring order (oldest first). These are the secrets a delivery attempt signs with.
- `removeRingSecret(ring, id)`: returns the ring without that entry. This is the second half of a rotation.

## Relationships
- `src/infrastructure/security/versioned-secret.ts`: provides `encryptVersionedSecret`, `decryptVersionedSecret` and the `SecretBinding` type.
- `src/modules/webhooks/config.ts`: supplies `getWebhookEncryptionKeyRing` (backed by `NODE_WEBHOOK_SECRET_ENCRYPTION_KEY`) and `getWebhookSecretOverlapMs` (`NODE_WEBHOOK_SECRET_OVERLAP_HOURS`).
- `src/modules/webhooks/model.ts`: defines the `WebhookSecretRingEntry` type used throughout.
- `src/modules/webhooks/services/*` (`attempt`, `reencrypt`, `subscriptions`, `actions`), the integration tests, `src/modules/webhooks/tests/unit/secrets.test.ts` and `scenarios/webhooks.ts` are graph neighbors, so they depend on or exercise this module. Their code is not shown here. The comments suggest `attempt` signs deliveries with `activeRingSecrets` and `reencrypt` rewraps using `ringSecretBinding`.

## Notes
- The entry `id` is the AAD tail because the parent subscription has no `_id` when its first secret is minted. An entry's ciphertext therefore only decrypts with its own id.
- The ring must be passed in oldest first. Both `liveRingEntries` and `retiringRingSecrets` rely on this order.
- Order in `webhook-signature` matters. The newest signature comes last, so a consumer sees the secret about to retire first.
- The overlap window limits how long a leaked, superseded secret can keep signing.
- Expiry is judged only at read time. `liveRingEntries` does not mutate the ring, and `removeRingSecret` is the only function that removes an entry.
