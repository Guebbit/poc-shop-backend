---
source: src/modules/addresses/tests/contract/api.contract.test.ts
source_sha256: ef05e9827867bae39e9a81379ebf6b6b10f55265154eb127a0b38e7d46cb057b
context_sha256: 65ef95e6aa4918d4a5b43bee4c0ef450808fe27c7b5ecd11d299d41ea41296fe
generated_at: 2026-12-14T12:04:05.891852+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/addresses/tests/contract/api.contract.test.ts

## Purpose
Contract tests for the address book, exercised over real HTTP at `/account/addresses`. The routes are mounted under `/account` but owned by the addresses module, so their suite lives here instead of with the `account` module's own tests.

## Key elements
- **`setupTestDb()`**: called at the top level to prepare the test database.
- **`describe('the address book: /account/addresses')`**: the main suite. It defines a `HOME` fixture address and covers these cases:
  - **Full lifecycle**: add, list, update (PATCH) and remove (DELETE). The first address becomes the default automatically. Adding a second with `default: true` moves the default. After the default is deleted, the surviving entry is promoted, so the book always has exactly one default. A POST returns 201 with a `location` header pointing at the new address.
  - **`PUT /:id/default`**: moves the default and is idempotent. Repeating it returns an identical body. An unknown id returns 404.
  - **`default` in a PATCH body**: returns 422. The default is an action, not a field of one address.
  - **Validation errors (422)**: an incomplete POST body, and a `country` that is not an uppercase ISO 3166-1 alpha-2 code. The `it.each` cases are `Italy`, `it` and `ITA`.
  - **404s**: PATCH and DELETE on an id the caller does not hold.
  - **`PUT /:id`**: replaces the whole entry. The five identity fields (`fullName`, `street`, `city`, `zip`, `country`) are required, and an omitted `label` is cleared (RFC 9110). A body missing a field returns 422.
  - **`PATCH` with `label`**: `null` clears the label and leaves other fields unchanged. `""` returns 422.
- **`describe('GET /account/addresses/{addressId}')`**: has its own `OFFICE` fixture and covers two cases:
  - Reading one of the caller's own entries.
  - An unknown id, a malformed id (`not-an-id`) and another account's entry all return the same 404.

## Relationships
- **`tests/support/contract.ts`**: imported for its side effects via `@tests/contract`. That import is presumably where the response-contract validation is wired in. The file doesn't show this.
- **`tests/support/setup-test-db.ts`**: provides `setupTestDb`.
- **`tests/support/http.ts`**: provides `api()`, which builds the requests, and `authenticateAs(role)`, which returns a `bearer` token. The tests authenticate as `'user'`, and as `'admin'` for the "another account" case.
- **`tests/support/ids.ts`**: provides `MISSING_ID`, a well-formed id that matches no entry, used for the 404 cases.
- **`tests/support/api.ts`**: a graph neighbor, but this file does not import it directly.

## Notes
- Every case is authenticated with a `Authorization` bearer header.
- The tests assert that "not found", "malformed id" and "not yours" all give the same 404. This stops the API from confirming that an id belongs to someone else.
- Many cases only assert the status code (such as 422 or 404). The test names say they "match the error contract", so the body shape is presumably checked by the contract setup.
