---
source: src/modules/orders/tests/integration/reencrypt.test.ts
source_sha256: 5d9e5440b50fa170cfa3b7bb86efc7b2674146f064363299d01cf9ac2e0bcd8a
context_sha256: 30c927a0c816f872a82fc237f365fd51b67071c53810b6bec4d9dd72f5166c46
generated_at: 2026-12-14T13:32:49.664337+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/reencrypt.test.ts

## Purpose
Integration tests for the orders module's `reencrypt` walk. After a PII key rotation, an order's frozen addresses and notes should move from the old key's label to the new key's, and the order should still serialize. The tests read raw documents below the repository's own decrypt to check the stamped key version.

## Key elements
- `ROTATED_PII_KEY`: a ring string simulating a mid-rotation deployment. It has a new key in front and the worker's own test key (`test-pii-encryption-key`) behind it.
- `NEW_KEY`: the first entry from `parseVersionedKeyRing(ROTATED_PII_KEY)`. Its `.version` is the label the tests expect on rewritten values.
- Test 1, addresses and notes: creates an order with a shipping address and notes, runs `ordersModule.reencrypt(false)`, and expects `report.rewritten` to be 6. It then checks that the raw `notes` carries the new key version and that the reloaded order's `toJSON().shippingAddress.city` is still `London`.
- Test 2, billing VAT number: creates an order with a billing address that includes `vatNumber`, runs `reencrypt(false)`, and expects `rewritten` to be 6. It then checks that the raw `billingAddress.vatNumber` has the new key version and still reads back as `IT01234567890`.
- Test 3, staff note on the timeline: adds a note as an admin through the order service. After `reencrypt(false)`, it expects `rewritten` to be 1. It then checks that the raw `note_added` event's `text` is on the new key and that `timelineAs(id, asAdmin())` still returns the plaintext.

## Relationships
- `versioned-secret`: supplies `parseVersionedKeyRing` and `keyVersionOf`, used to derive the new key's version and read the version stamp from raw ciphertext.
- `../../module` (`ordersModule`): provides the `reencrypt(false)` entry point under test.
- `../../model`: exports `orderModel` and `orderEventModel`. The tests use them to read stored values raw, bypassing decrypt, and to reload an order through the model.
- `../../services`: exports `orderService`, which the third test uses to create the timeline note.
- `../factories` (orders): `createOrder`, `toOrderItem` and `timelineAs`.
- Users and products `tests/factories`: `createUser` and `createProduct` provide fixtures.
- `tests/support/*`:
  - `setupTestDb` sets up the test database.
  - `withEnvironmentOverrides` sets `NODE_PII_ENCRYPTION_KEY` for the duration of each run.
  - `callerContextAs` and `asAdmin` supply admin caller contexts.

## Notes
- Fixtures are created under the default environment key. The rotated key ring is applied only inside `withEnvironmentOverrides`, so `reencrypt` runs with the new key first and the old key still available to decrypt.
- The tests pass `false` to `reencrypt`. The file does not say what that argument means.
- The expected `rewritten` count is 6 in the first two tests and 1 in the third. The file does not say which fields make up those counts.
