---
source: src/modules/webhooks/tests/unit/secrets.test.ts
source_sha256: 51d06ed54c8e50697e9c6d87e9342f6c2e62a5eef5871872c66aaa6b1b190df4
context_sha256: aa3137ca307b2d38b18ea1b65346da806b53c7c9dcb93ea9a0003af662bfdc99
generated_at: 2026-12-14T15:01:46.728631+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/unit/secrets.test.ts

## Purpose
Unit tests for the webhook secret-ring helpers in `src/modules/webhooks/secrets.ts`: encryption at rest, minting, active/live/retiring selection under the overlap window, and removal. The crypto and version-mismatch behavior is tested elsewhere (`tests/unit/infrastructure/security/versioned-secret.test.ts`); this file only covers the wiring. `NODE_WEBHOOK_SECRET_ENCRYPTION_KEY` is set for all suites by `tests/support/setup-environment.ts`.

## Key elements
- **`encryptRingSecret` / `decryptRingSecret`**: tests that a secret round-trips, and that a ciphertext decrypted under a different entry id (`'entry-2'` vs `'entry-1'`) throws.
- **`mintRingSecret`**: tests that it returns a `whsec_`-prefixed plaintext and an entry with a UUID v4 `id`, a `Date` `createdAt`, and a `ciphertext` that decrypts (with the entry id) to the plaintext. Also tests that each mint is unique.
- **`activeRingSecrets`**: tests that it decrypts all entries in ring order (oldest first) and returns `[]` for an empty ring. It takes an optional `now`.
- **`mintedAt(at)`** (local helper): mints a secret and overrides `entry.createdAt`, so expiry can be tested without waiting.
- **Overlap window tests**: a superseded secret still signs at 24 hours after its mint. It is dropped 25 hours after its own mint, which is 24 hours after its successor's mint (the test uses a successor minted one hour later). `liveRingEntries` mirrors this filtering. The newest secret never expires, however old.
- **`retiringRingSecrets`**: returns `{ id, retiresAt }` for superseded entries, where `retiresAt` is the successor's `createdAt` plus 24 hours. It returns nothing for a ring of one, or once the window has ended.
- **`removeRingSecret`**: removes only the entry with the given id, and is a no-op for an unknown id.

## Relationships
- Imports all seven functions under test from `@modules/webhooks/secrets` (`src/modules/webhooks/secrets.ts`).
- Imports the `WebhookSecretRingEntry` type from `src/modules/webhooks/model.ts` to type ring arrays.

## Notes
- The 24-hour default window is exercised via the default `now`-based API. Tests pass an explicit `now` to control time rather than faking timers.
- Ciphertexts are bound to their entry id, so an entry cannot be moved to another ring slot.
