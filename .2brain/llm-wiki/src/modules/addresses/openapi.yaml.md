---
source: src/modules/addresses/openapi.yaml
generated_at: 2026-12-19T11:19:07.944865+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/addresses/openapi.yaml

## Purpose
OpenAPI 3.1 contract for the `addresses` module, which is the authenticated user's saved address book. It defines the `/account/addresses` endpoints, their error codes, and the module's schemas. It also declares the module's section of the account data export. The contract is module-scoped, so removing the module removes its paths and its export section.

## Key elements
- **`x-error-codes`**: declares `ADDRESS_BOOK_LIMIT_REACHED` (409). It fires when the book already holds `NODE_ADDRESS_BOOK_MAX` entries (20 by default).
- **`x-personal-data.addresses`**: an array of `Address`. The bundler adds it to `AccountExportResponse` for `POST /account/export`.
- **`/account/addresses`**
  - `GET listAddresses`: returns the whole book, unpaged, as `AddressesResponse`.
  - `POST createAddress`: takes `CreateAddressRequest` and an `Idempotency-Key` header. It returns 201 with the new `Address` and a `Location` header. Per-operation error codes are `IDEMPOTENCY_IN_FLIGHT` and `ADDRESS_BOOK_LIMIT_REACHED` (409), and `IDEMPOTENCY_KEY_MISMATCH` (422).
- **`/account/addresses/{addressId}`**
  - `GET getAddress`
  - `PUT replaceAddress`: full replace using `ReplaceAddressRequest`. An omitted optional field is cleared.
  - `PATCH updateAddress`: merge-patch (RFC 7396) using `UpdateAddressRequest`. It accepts both `application/json` and `application/merge-patch+json`, and `null` clears an optional field.
  - `DELETE deleteAddress`: returns 204.
- **`/account/addresses/{addressId}/default`**
  - `PUT setDefaultAddress`: has no body and is idempotent. It returns the `Address` with `default true` and demotes the previous default in the same write.
- **`components.schemas.Address`**: `OrderAddress` plus `id`, `label` and `default`. It has `additionalProperties: false`. Required fields are `id`, `fullName`, `street`, `city`, `zip`, `country` and `default`. The remaining schemas (`AddressesResponse`, `CreateAddressRequest`, `ReplaceAddressRequest`, `UpdateAddressRequest`) are referenced but fall outside the visible portion of the file.

## Relationships
- **`src/modules/addresses/module.ts`**: the runtime implementation that this contract describes.
- **`src/modules/antibot/openapi.root.yaml`** and **`src/modules/cart/openapi.yaml`**: graph neighbors. This file contains no direct `$ref` to either one in the visible content. The only mention of checkout is the description of the default address, which says checkout ships to it when no `addressId` is named.
- This file also uses `$ref` to a shared root contract at `../../../shared/contracts/openapi.root.yaml`. It is not a listed graph neighbor. It supplies the shared `Id` schema, the `Unauthorized`, `Conflict`, `NotFound`, `ValidationError` and `NoContent` responses, the `IdempotencyKeyHeader` parameter, and the `Location` header.

## Notes
- **Default invariant**: whenever the book is non-empty, exactly one entry is the default. The API maintains this, not the client.
  - The first entry added becomes the default automatically.
  - A later `POST` takes the default only if it sends `default true`.
  - Deleting the default promotes the oldest remaining entry.
- **`default` is not writable on `PUT` or `PATCH`.** It can only be changed through `PUT .../{addressId}/default`.
- **Refetch after default changes.** Creating with `default true`, deleting the default, or setting the default all change a different row, so clients showing the book should refetch it.
- **Ownership is hidden.** For the get, replace, update and set-default operations, another user's entry, an unknown id and a malformed id all return the same 404.
- **Idempotency reuse.** The 422 on `POST` also covers reusing an `Idempotency-Key` with a different body.
- **Indentation.** The file uses 4-space indentation and bearer authentication on every operation.
