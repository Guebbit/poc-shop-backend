---
source: src/modules/addresses/openapi.yaml
source_sha256: d53bfa195d0bc9c15f9de939ebca6b74256b7843dd15c8cc20ce3f1f3babb9b3
context_sha256: 054619a33846607474ea7383365f1a7d5f3fb2134b0f912ae2c5438a5b253871
generated_at: 2026-12-14T12:03:39.274505+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/addresses/openapi.yaml

## Purpose
OpenAPI 3.1 contract for the `addresses` module. It defines the authenticated user's address book under `/account/addresses`: the paths, request and response shapes, error codes, and the module's section of the account data export. Shared pieces (responses, parameters, headers, the `Id` schema) are referenced from the root contract instead of being redefined.

## Key elements
- **`x-error-codes`**: declares `ADDRESS_BOOK_LIMIT_REACHED` (409). It fires when the book already holds `NODE_ADDRESS_BOOK_MAX` entries (20 by default).
- **`x-personal-data`**: adds an `addresses` section (an array of `Address`) to `AccountExportResponse` for `POST /account/export`. The bundler does the merge. Removing the module removes the section.
- **`/account/addresses`**
  - `GET listAddresses`: unpaged list (`AddressesResponse`). When the book is non-empty, exactly one entry has `default`.
  - `POST createAddress`: returns 201 with a `Location` header. It takes an `Idempotency-Key` header and declares 409 (`IDEMPOTENCY_IN_FLIGHT`, `ADDRESS_BOOK_LIMIT_REACHED`) and 422 (`IDEMPOTENCY_KEY_MISMATCH`). The first entry becomes the default automatically. Later entries take the default only if they send `default true`, which demotes the previous holder.
- **`/account/addresses/{addressId}`**
  - `GET getAddress`
  - `PUT replaceAddress` (`ReplaceAddressRequest`): full replace, and omitted optional fields are cleared.
  - `PATCH updateAddress` (`UpdateAddressRequest`): merge patch per RFC 7396. It accepts `application/json` and `application/merge-patch+json`, and `null` clears an optional field.
  - `DELETE deleteAddress`: returns 204. Deleting the default promotes the oldest remaining entry.
- **`/account/addresses/{addressId}/default`**: `PUT setDefaultAddress` has no body and is idempotent. It returns the entry with `default true` and demotes the previous default in the same write.
- **`components.schemas.Address`**: `OrderAddress` plus the book-entry facts `id` and `default`. It sets `additionalProperties: false` and requires `id`, `fullName`, `street`, `city`, `zip`, `country` and `default`. It also has an optional `label`. The other schemas referenced above (`AddressesResponse`, `CreateAddressRequest`, `ReplaceAddressRequest`, `UpdateAddressRequest`) are defined in the `components` section.

## Relationships
- **`shared/contracts/openapi.root.yaml`**: supplies the shared `$ref` targets via relative paths:
  - responses: `Unauthorized`, `NotFound`, `Conflict`, `ValidationError`, `NoContent`
  - parameter: `IdempotencyKeyHeader`
  - header: `Location`
  - schema: `Id`
  
  It also owns `AccountExportResponse`, which receives this module's `x-personal-data` section, and the `bearerAuth` scheme used by every operation.
- **`src/modules/addresses/module.yaml`**: the module's manifest. The two files form one module, but nothing in this file's visible content shows what `module.yaml` declares.

## Notes
- Every operation uses the `Account` tag and `bearerAuth`.
- Someone else's address, an unknown id and a malformed id all return the same 404, so the API doesn't reveal other users' entries.
- `default` is not accepted on PUT or PATCH. The default is the book's pointer, moved only by `PUT .../{addressId}/default`, or by `POST` with `default true`.
- Changing the default (create, set default, delete) alters other rows, so clients showing the book should refetch it.
- `POST` 422 also covers reuse of an `Idempotency-Key` with a different body, as noted in a comment beside the 422 response.
