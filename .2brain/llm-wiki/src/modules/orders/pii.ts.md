---
source: src/modules/orders/pii.ts
generated_at: 2026-12-19T11:43:51.050243+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/pii.ts

## Purpose
Field-level encryption codec for the personal text an order freezes: the embedded shipping and billing addresses and the buyer's notes. It is the orders twin of `src/modules/addresses/pii.ts` and uses the same `NODE_PII_ENCRYPTION_KEY` ring. It is an explicit codec rather than mongoose getters or setters. A getter would make `toJSON` ship ciphertext, copying a foreign subdocument would double-encrypt, and a setter would run on query filters and silently match nothing. `orders.email` stays plaintext so login-style lookups work.

## Key elements
- `OrderAddressField`: a type for the encrypted address fields. It is `PostalAddressField | 'vatNumber'`.
- `OrderAddressPath`: a type, either `'shippingAddress'` or `'billingAddress'`.
- `ADDRESS_PATHS`: both address paths, walked on every order.
- `addressFieldsOf(path)`: returns the fields to encrypt for a path. These are the shared postal fields, plus `vatNumber` for the billing address only.
- `addressAad(path, field, orderId)`: builds the AAD `orders:<path>.<field>:<orderId>`.
- `notesAad(orderId)`: builds the AAD `orders:notes:<orderId>`.
- `timelineNoteAad(orderId)`: builds the AAD `orders:timeline-note:<orderId>`, for a staff note's text on the timeline.
- `encryptOrderPii(data, orderId)`: returns a new object with both addresses and `notes` encrypted. Other fields are untouched.
- `decryptOrderAddress(address, path, orderId)`: decrypts one stored address. Readers that hold the ciphertext row use it, such as the invoice issuers.
- `decryptSerializedOrder(serialized)`: decrypts a serialized order in place, using `serialized.id` as the AAD id. It covers both addresses and `notes`.
- `ORDER_ADDRESS_PII_FIELDS` (not exported): the shared `POSTAL_ADDRESS_FIELDS`, narrowed at compile time.
- `mapAddress` (not exported): applies a converter to each present address field.

## Relationships
- `src/domain-primitives/postal-address.ts`: supplies `POSTAL_ADDRESS_FIELDS` and `PostalAddressField`, the base list of encrypted address fields.
- `src/infrastructure/security/pii-encryption.ts`: supplies `encryptPii` and `decryptPii`, which do the actual crypto.
- `src/types/index.ts`: supplies the `OrderAddress` and `OrderBillingAddress` contract types.
- `src/modules/orders/repository.ts`: per the module doc, writes go through its `orderRepository.create`, which encrypts.
- `src/modules/orders/model.ts`: per the module doc, `applyOrderTransform`'s `after` hook decrypts on reads.
- `src/modules/orders/services/timeline.ts`: per the module doc, `appendTimeline` encrypts staff note text with the timeline-note AAD.
- `src/modules/orders/presenter.ts`: per the module doc, it decrypts the staff note text.
- `src/modules/orders/services/read.ts` and `src/modules/orders/services/reencrypt.ts`: graph neighbors, presumably users of these helpers. The file itself doesn't show how they use it.

## Notes
- The order `_id` is part of every AAD, so a field copied to another order fails its auth tag. `encryptOrderPii` therefore needs the id assigned before encrypting.
- `mapAddress` skips `undefined` fields, so optional `phone` and `vatNumber` don't become the string `"undefined"`.
- `ORDER_ADDRESS_PII_FIELDS` has a compile-time guard. If the `OrderAddress` contract gains an address field that is missing from the shared primitive, the type resolves to `never` and `tsc` fails. This stops the field being stored as plaintext.
- `decryptSerializedOrder` mutates its argument and casts the stored address shape.
