---
source: src/modules/addresses/model.ts
source_sha256: dfbfaf1456e42c62d3de28074d024f3d39802e0600d0ac1557203afebc0edfe3
context_sha256: eedee952a9124ad3adc8dc725081e324ac6bbd75054d99908c4722f1b0530109
generated_at: 2026-12-14T12:03:10.953893+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/addresses/model.ts

## Purpose
Defines the Mongoose model for the address book. There is one document per user, keyed by `userId`, following the cart's pattern. Editing an address then touches one small document instead of the whole account. Entries are addressed individually, so two entries can hold identical fields and still be "home" and "office". Because of that, each subdocument keeps its own `_id`.

## Key elements
- `AddressItem`: the stored entry type. It has an optional `_id`, `label` and `phone`, and required `fullName`, `street`, `city`, `zip`, `country` and `default`.
  - `default` is a boolean. Exactly one entry carries `true` whenever the book is non-empty.
  - The repository's writes maintain that invariant, and the client is never trusted for it.
  - The field is named `default` to match the wire name, so no mapping layer is needed.
- `AddressBookDocument`: the document interface. It has `userId`, `items`, and optional `createdAt` and `updatedAt`.
- `AddressBookModel`: the `Model<AddressBookDocument>` type. Queries live in `./repository`.
- `addressItemSchema` (not exported): the subdocument schema. It holds `label`, the spread of `postalAddressPaths`, and `default` (Boolean, default `false`). It sets `_id: true` explicitly, which is what separates it from the cart and wishlist line schemas.
- `addressBookSchema` (exported): the main schema.
  - `userId` is an ObjectId that refs `User`, is required, and is `unique`.
  - `items` is an array of `addressItemSchema` that defaults to `[]`.
  - The schema has `timestamps: true`.
- `applyAddressBookTransform`: the return value of `applySerialization(addressBookSchema)`. It normalizes serialized books by renaming `_id` to `id` and dropping `__v`. The repository factory needs it for lean reads.
- `addressBookModel`: the compiled model, registered as `'AddressBook'`.

## Relationships
- `src/infrastructure/persistence/postal-address-paths.ts` supplies the shared postal fields (`fullName`, `street`, `city`, `zip`, `country`, `phone`) that are spread into the item schema.
- `src/infrastructure/persistence/serialize.ts` provides `applySerialization`. This file calls it on both the item schema and the book schema.
- `src/modules/addresses/repository.ts` queries against `addressBookModel`. Its mutations are single `findOneAndUpdate({ userId }, …)` calls.
- `src/modules/addresses/service.ts` maps entries by hand, so no request path uses the item schema's serialization.
- `tests/integration/scenarios/shop.test.ts` is the only reader of that item serialization. Its conformance check reads a seeded book's `toJSON()` through it.
- Further neighbors are `factories.ts`, `pii.ts`, `presenter.ts`, `reencrypt.ts`, `index.ts` and `src/modules/cart/services/checkout.ts`, plus the address integration, schema-contract and erasure tests. They sit next to this model in the dependency graph. The file's content doesn't show how each uses it.

## Notes
- `unique: true` on `userId` makes "one book per user" a database-level guarantee.
- Item serialization turns `_id` into `id`, like the product snapshot embedded in an order line.
- `postalAddressPaths` is spread into the item schema, so the item's postal fields are defined outside this file.
