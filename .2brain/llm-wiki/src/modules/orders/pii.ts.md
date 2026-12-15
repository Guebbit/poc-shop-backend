---
source: src/modules/orders/pii.ts
source_sha256: 3d850960049d5f8363b87e6d1259a32855289962c6e23e5ebe39b77297dc6717
context_sha256: 111d7c48f34c303fb035f26a1d487cc0752d6bff8b1cafa5d02d4f208deb35e2
generated_at: 2026-12-15T06:20:48.966746+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/pii.ts

## Purpose
Field-level encryption codec for the personal text an order freezes: the embedded shipping and billing addresses and the buyer's `notes`. It is the twin of `src/modules/addresses/pii.ts` and uses the same `NODE_PII_ENCRYPTION_KEY` ring. It uses explicit encrypt and decrypt functions instead of mongoose getters or setters. Getters would make `toJSON` ship ciphertext, copying a subdocument would double-encrypt, and setters would run on query filters, so an encrypted path in a filter would silently match nothing.

## Key elements
- `encryptOrderPii(data, orderId)` returns a copy of an order about to be written, with present address fields and `notes` encrypted. The order `_id` must be assigned first because it is part of every AAD.
- `decryptOrderAddress(address, path, orderId)` decrypts one stored address. It is for readers that hold the ciphertext row, such as the invoice issuers.
- `decryptSerializedOrder(serialized)` decrypts a serialized order in place. It reads `serialized.id` as the AAD and handles both addresses and `notes`.
- `addressFieldsOf(path)` returns the encrypted fields for an address path. These are the shared postal fields, plus `vatNumber` for `billingAddress` only.
- `ADDRESS_PATHS` lists `shippingAddress` and `billingAddress`, the paths walked on every order.
- `OrderAddressPath` and `OrderAddressField` are the types for those paths and fields.
- AAD builders:
  - `addressAad(path, field, orderId)` produces `orders:<path>.<field>:<id>`.
  - `notesAad(orderId)` produces `orders:notes:<id>`.
  - `timelineNoteAad(orderId)` produces `orders:timeline-note:<id>`.
- `ORDER_ADDRESS_PII_FIELDS` (not exported) is `POSTAL_ADDRESS_FIELDS` with a compile-time check against `OrderAddress`.
- `mapAddress` (not exported) applies a converter to each present field and leaves absent fields absent.

## Relationships
- `src/infrastructure/security/pii-encryption.ts` supplies `encryptPii` and `decryptPii`, which do the actual cryptography.
- `src/domain-primitives/postal-address.ts` supplies `POSTAL_ADDRESS_FIELDS` and `PostalAddressField`, the shared list of personal address fields.
- `src/types/index.ts` supplies `OrderAddress` and `OrderBillingAddress`.
- Per the module docs, writes are encrypted on create and reads are decrypted in `applyOrderTransform`'s `after` hook.
- `appendTimeline` encrypts a staff note's text on the timeline, and the presenter decrypts it.
- `model.ts`, `presenter.ts` and the `services/` neighbors (`read`, `reencrypt`, `timeline`) are listed as graph neighbors. The file itself does not show which of its exports each one uses.

## Notes
- The AAD includes the order `_id`, so a field copied to another order fails its authentication tag.
- `orders.email` is deliberately left in plaintext because login-style lookups need it.
- Adding a field to the `OrderAddress` contract without adding it to the shared primitive makes `ORDER_ADDRESS_PII_FIELDS` type `never`. This fails `tsc` instead of storing the field as plaintext.
- Absent optional fields (`phone`, `vatNumber`) are skipped, so they never become the string `"undefined"`.
- `decryptSerializedOrder` casts addresses to the stored shape and assumes the `_id` has already become `id`.
