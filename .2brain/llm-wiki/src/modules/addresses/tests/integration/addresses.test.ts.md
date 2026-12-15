---
source: src/modules/addresses/tests/integration/addresses.test.ts
source_sha256: 8a0710920ec3750bd1bac54c79f2169437c4ee820c846cc69d7fcbcc51143ac6
context_sha256: df9821d1677a6744771d5be8f74457d78628b63a43423598cee47ffcb4e71b50
generated_at: 2026-12-14T12:04:16.663515+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/addresses/tests/integration/addresses.test.ts

## Purpose
Integration tests for the address book, driven through `addressService` against a real test database. The file is organised around one invariant: a non-empty book has exactly one default entry, however it got there. It also covers the per-book entry cap, ownership checks, and PII encryption at rest.

## Key elements
- **`labelsOf(userId)`**: returns the labels of the caller's book in stored order, read through `addressService.list`.
- **`withCap(body)`**: runs `body` with `NODE_ADDRESS_BOOK_MAX=3` through `withEnvironmentOverrides`, so cap cases don't have to write many entries.
- **`defaults(userId)`**: returns the entries with `default: true`, read through the service. The tests assert it has at most one.
- **`describe('the one-default invariant')`**:
  - The first entry becomes the default.
  - A later entry takes the default only by asking, via `setDefault`, which demotes the holder.
  - `setDefault` is idempotent.
  - `setDefault` on another user's entry returns 404.
  - Creating with `default: true` demotes the holder.
  - An ordinary `update` leaves the assignment alone.
  - Removing the default promotes the oldest remaining entry.
- **`describe('adding an entry that claims the default')`**:
  - Leaves exactly one default.
  - Stores a label like `$items` as plain text. The entry is wrapped in `$literal` in the update pipeline.
  - Stamps `createdAt` and `updatedAt` on a book created by the first entry.
- **`describe('the address-book cap')`**:
  - The entry past the cap gets a 409 with code `ADDRESS_BOOK_LIMIT_REACHED`, and nothing is written.
  - Removing an entry makes room again.
  - 12 concurrent adds produce exactly 3 successes and 9 failures.
  - Concurrent `default: true` creates still leave one default.
- **`describe('ownership')`**: another user's `update` or `remove` returns the same 404 as an invented id, and the owner's entry is unchanged.
- **`describe('PII at rest')`**:
  - A raw `addressBookModel` read shows `fullName`, `street`, `city`, `zip`, `country` and `phone` stored encrypted, not as the submitted plaintext.
  - `fullName` matches the versioned-secret wire format `^[\da-f]{16}(?::[\da-f]+){3}$`.
  - A service `list` round-trips back to the plaintext.
  - A further case, which the file shows only the start of, covers refusing a field copied onto another entry or field because the entry id is in the AAD.

## Relationships
- **`../../service`** (`addressService`): the system under test. It provides `list`, `create`, `update`, `remove` and `setDefault`.
- **`../../model`** (`addressBookModel`): used directly to check timestamps and to read raw stored (encrypted) documents.
- **`./fixtures`**: supplies the `HOME` and `OFFICE` address payloads.
- **`@modules/users/tests/factories`** (`createUser`): creates owner and stranger users. Ownership cases pass explicit `email` and `username`.
- **`@tests/setup-test-db`** (`setupTestDb()`): called once at module level to set up the test database.
- **`@tests/environment`** (`withEnvironmentOverrides`): overrides the cap setting for the cap tests.
- **`@tests/response`** (`asReject`): narrows a failed result so `status` and `errors[0].code` can be read.

## Notes
- The service and model are imported by relative path, not through the module's `index.ts` barrel. The file says CLAUDE.md's barrel rules apply to tests too.
- The 404 for someone else's entry is deliberately identical to the 404 for a nonexistent one.
- The cap is enforced in the update's filter, which is why it holds under concurrency.
- The PII test bypasses the repository's decrypt on purpose, to see what a raw DB read or stolen backup would see.
