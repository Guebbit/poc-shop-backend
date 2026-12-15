---
source: src/modules/webhooks/config.ts
source_sha256: 93c1fdab33213f9dec862dacaf1905c7332b9e454618f020a93166bf0cee79cc
context_sha256: e855a9c8d6a1901ce852a60d787dc9ad866539914693019b745f9c0ced000ed6
generated_at: 2026-12-14T14:50:36.590977+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/config.ts

## Purpose
Declares the webhooks module's environment-derived configuration and exposes typed getters for it. Values are read per call rather than captured at import, so tests can vary them per case. A deployment changes one by restarting. This follows the pattern set by `src/modules/inventory/config.ts`.

## Key elements
- `webhooksConfig`: the config object built with `defineConfig({ name: 'webhooks', shape })`. It declares four env vars:
  - `NODE_WEBHOOK_SECRET_ENCRYPTION_KEY`: a `versionedKeyRing` field. It is required, with `minLength: 16`, `minBytes: 32`, and a rejected placeholder value (`your-webhook-secret-encryption-key-here`).
  - `NODE_WEBHOOK_SUBSCRIPTION_CAP`: int, default 20, min 1.
  - `NODE_WEBHOOK_SECRET_OVERLAP_HOURS`: int, default 24, min 1.
  - `NODE_WEBHOOK_DELIVERY_RETENTION_DAYS`: int, default 30, min 1.
- `getWebhookEncryptionKeyRing()`: returns the parsed `VersionedKey[]` used to encrypt subscription secret rings.
- `getWebhookSubscriptionCap()`: the maximum number of subscriptions one tenant may hold. It guards against unbounded fan-out, since one event produces one delivery per subscription.
- `getWebhookSecretOverlapMs()`: the overlap window in milliseconds (hours × `HOUR_MS`). A superseded ring secret keeps signing for this long after its replacement was minted (the Standard Webhooks bounded overlap).
- `getWebhookDeliveryRetentionDays()`: how many days a delivery row lives before Mongo's TTL index removes it.

## Relationships
- `@infrastructure/config/define` provides `defineConfig`, and `@infrastructure/config/fields` provides the `int` and `versionedKeyRing` field builders.
- `@infrastructure/security/versioned-secret` supplies the `VersionedKey` type. The key ring wire format is parsed by `parseVersionedKeyRing`.
- `@domain-primitives/time` supplies `HOUR_MS` for the hours-to-milliseconds conversion.
- `secrets.ts` uses the encryption key ring to encrypt each subscription's secret ring.
- `src/modules/webhooks/services/subscriptions.ts` checks the subscription cap against a per-tenant count before every create, and again by insertion rank afterward, to close the race at the boundary.
- `model.ts` reads the delivery retention days at import time, because the TTL index is created once at startup.

## Notes
- The retention getter is the one value effectively fixed at startup. The model reads it at import time, even though the getter itself reads the config on each call.
- The placeholder key is rejected so stored secrets can't be recovered by anyone who has read the repo. The file says this is the same guard `NODE_TOTP_ENCRYPTION_KEY` uses, and the key ring is parsed the way `src/modules/account/session/config.ts`'s `getTotpEncryptionKeyRing` parses its own.
