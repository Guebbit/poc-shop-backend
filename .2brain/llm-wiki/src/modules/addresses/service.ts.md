---
source: src/modules/addresses/service.ts
source_sha256: c17e16ddcd691da43516dd56ad183f8e80f8a7176c68eb79cb0965357c0fb310
context_sha256: 4479ea13e87118f0e2c8fcaa10b793add4d80b444079484b348e869f804c4e2e
generated_at: 2026-12-14T12:03:50.380371+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/addresses/service.ts

## Purpose
The address-book service: the single entry point through which controllers and sibling modules read and write a user's addresses. It wraps the repository, presents results through the presenter, and turns outcomes into HTTP-style success or reject responses. A write to one entry answers that entry. The list and removal answer the whole book, because "exactly one default" is a property of the list.

## Key elements
- `addressService` (the only export), an object exposing:
  - `list(userId)` returns an `AddressesView`. A missing book and an empty book are the same state, so it returns an empty view and never a 404.
  - `get(userId, addressId)` returns one entry from the caller's own book. Another user's id gets the same 404 (`addresses.not-found`) as a nonexistent one.
  - `create(userId, entry)` calls `addEntry`, which decides the default slot. It returns the new entry (the last item of the book) with 201. When the repository returns `ADDRESS_BOOK_LIMIT_REACHED`, it returns 409 with `ERROR_CODES.ADDRESS_BOOK_LIMIT_REACHED` and the message `addresses.book-full`. The limit is described as `NODE_ADDRESS_BOOK_MAX`.
  - `update(userId, addressId, changes)` returns the updated entry with 200, or 404.
  - `setDefault(userId, addressId)` makes the entry the default and demotes the previous holder. It returns the entry with 200, or 404.
  - `remove(userId, addressId)` returns 204 with no body, or 404. The repository keeps the one-default invariant.
  - `resolve(userId, addressId?)` returns the raw `AddressItem` for checkout. With an id, it returns the matching item, or `null` if there is none. Without an id, it returns the default item, or `undefined`.
  - `removeByUserId(userId, session)` deletes the book inside the caller's transaction. It is the `personalData.erase` hook.
  - `minimise(userId)` makes the same delete without a transaction. It is the `personalData.minimise` hook and is safe to retry.
  - `reencrypt` is `reencryptAddressBooks` from `./reencrypt`, re-exposed unchanged.

## Relationships
- **`./repository`**: the only data access. It uses `addressBookRepository` (`findByUserId`, `addEntry`, `updateEntry`, `setDefault`, `removeEntry`, `deleteByUserId`) and the `ADDRESS_BOOK_LIMIT_REACHED` sentinel.
- **`./presenter`**: `presentAddress`, `presentAddressOf` and `presentAddresses` map stored items to wire shapes. `AddressesView` is the type `list` returns.
- **`./model`**: supplies the `AddressItem` type returned by `resolve`.
- **`./reencrypt`**: supplies `reencryptAddressBooks`, exposed as `reencrypt`.
- **`@infrastructure/http/response`**: `generateSuccess` and `generateReject` build the response envelopes.
- **`@infrastructure/i18n`**: `t()` localises the error messages.
- **`@api/error-codes`**: supplies `ERROR_CODES`.
- **Controllers** (`controllers/get-address`, `get-addresses`, `post-address`, `update-address`, `put-address-default`, `delete-address`): the callers of this service.
- **`module.ts` / `index.ts`**: `module.ts`'s manifest wires `removeByUserId` and `minimise` as the personal-data hooks.

## Notes
- `resolve` deliberately separates `undefined` (no addresses and none named, which is allowed) from `null` (a named id that isn't the caller's or doesn't exist). Checkout must refuse `null`, so a stale id can't quietly become "no address".
- `resolve` returns the raw `AddressItem`, not the presented `Address`. It compares `String(item._id)` with `addressId`.
- `setDefault`, `remove` and other default-moving writes change a row other than the one answered, so clients showing the book should refetch it.
- `create` relies on `addEntry` appending, so it takes the last item as the new entry via a non-null assertion.
