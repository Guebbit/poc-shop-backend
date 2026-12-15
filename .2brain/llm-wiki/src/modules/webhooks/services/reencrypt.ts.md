---
source: src/modules/webhooks/services/reencrypt.ts
source_sha256: 296376cdb1dd1563716277fb2df6568ce31b298af0929a18bd5e91d2da4cfdfe
context_sha256: 8876b374b2836113188423ad7f86dbc509274a41141bad9b430677f4151acd8c
generated_at: 2026-12-14T14:57:35.992774+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/services/reencrypt.ts

## Purpose
Moves every webhook subscription's ring secrets onto the newest `NODE_WEBHOOK_SECRET_ENCRYPTION_KEY`. It is run by the ops script `reencrypt` and delegates the actual re-encryption to the repository, supplying the key ring and a description of which fields to re-encrypt.

## Key elements
- `fieldsOf` (module-private): maps a `WebhookSubscriptionDocument` to an `EncryptedField[]`, one entry per item in `subscription.secrets`. Each entry has:
  - `path`: `secrets.<index>.ciphertext`
  - `stored`: the entry's current `ciphertext`
  - `binding`: `ringSecretBinding(entry.id)`, which ties the ciphertext to that entry's id
  - `label`: `'webhooksubscriptions.secrets.ciphertext'`
- `reencryptWebhookSecrets(dryRun = false)` (exported): calls `webhookSubscriptionRepository.reencrypt({ ring: getWebhookEncryptionKeyRing(), fieldsOf }, dryRun)` and returns its result. With `dryRun`, it counts what a real run would move and writes nothing.

## Relationships
- `src/modules/webhooks/repository.ts`: provides `webhookSubscriptionRepository`, whose `reencrypt` method does the work.
- `src/modules/webhooks/config.ts`: `getWebhookEncryptionKeyRing()` supplies the key ring.
- `src/modules/webhooks/secrets.ts`: `ringSecretBinding` builds the per-entry binding for each field.
- `src/modules/webhooks/model.ts`: supplies the `WebhookSubscriptionDocument` type (type-only import).
- `src/infrastructure/security/reencrypt.ts`: supplies the `EncryptedField` type (type-only import). The module doc points there for the shared re-encryption logic.
- `src/modules/webhooks/services/index.ts`: a sibling in the services module. The file itself doesn't show how it is used there.

## Notes
- This file does no cryptography itself. It only describes the fields, and the repository and shared infrastructure handle the rest.
- Each ciphertext is bound to its own entry id, so it is tied to the entry it belongs to.
- `dryRun` defaults to `false`, so calling `reencryptWebhookSecrets()` with no argument performs real writes.
