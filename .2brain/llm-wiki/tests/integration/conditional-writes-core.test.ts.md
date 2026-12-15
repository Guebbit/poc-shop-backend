---
source: tests/integration/conditional-writes-core.test.ts
source_sha256: 14025769c60fc8ae6729fcfb5b84c2a32b02923b49b0b980c6774374b4ce08b3
context_sha256: 807002f4c93758588c336f6c1279484bf384517b2fc7ae46db8c76c968843796
generated_at: 2026-12-14T15:35:13.141313+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/conditional-writes-core.test.ts

## Purpose
Integration tests for conditional writes (RFC 9110 §13.1.1) on versioned rows: reads return an `ETag`, writes may send `If-Match`, and a row that moved since the caller read it yields 412. It is the "core" twin of `conditional-writes.test.ts`, which keeps the product and order samples. This file drives the same rule branches through notes, users, the caller's own account, webhook subscriptions and locales, so the rule stays covered when the shop modules are stripped. The version is the row's `editRevision` counter.

## Key elements
- `Resource` interface: describes what a versioned resource needs to be driven generically. Fields are `name`, `collection`, `seed`, `readyToDelete?`, `edit`, `expected`, `stored` and `deleteQuery?`.
- `RESOURCES`: the five configured resources: note, user, the caller's own account (`/account`), webhook subscription and language. Each edit touches one field that no lifecycle rule guards.
- `storedRevision(collection, id)`: reads `editRevision` straight off the Mongo collection through the mongoose `connection`.
- `etagOf(response)`: returns the response's `ETag` header and throws a `TypeError` if it is missing.
- `editPartOf(response)`: extracts the edit part of the two-part ETag (`"<editRevision>.<digest>"`).
- `describe.each(RESOURCES)` suite: runs these cases for every resource:
  - the ETag on the item read matches the stored counter, and `editRevision` is not in the body;
  - the counter moves by one per edit;
  - a matching `If-Match` writes and answers a new ETag;
  - a stale tag gives 412 `PRECONDITION_FAILED` and leaves the row unchanged;
  - no header means last writer wins;
  - `*` is accepted;
  - `garbage`, `"unclosed` and `W/"1"` give 412;
  - of two concurrent edits with the same tag, exactly one succeeds (`[200, 412]`).
- A separate `describe('a language: what moves its edit tag')` block starts with a test that a lowercase `/locales/pt-br` path matches and answers the stored tag. It uses `resourceNamed('a language')`, which is not defined in the visible part of the file.

## Relationships
- `@infrastructure/persistence/versioning` is imported for `PreconditionFailedError`, `runWithPrecondition`, `versionOf` and `etagOf` (aliased `etagFor`). Several of these are likely used in later tests that are not visible here.
- `@tests/http` provides `api()` and `authenticateAs('admin' | 'user')`. `@tests/setup-test-db` provides `setupTestDb()`, which is called at module load.
- The note, user, webhook subscription and locale models are used to read back the edited field (`stored`). The `webhookSubscriptionRepository`, `localeRepository` and `userRepository` imports and `setPassword` (from `users/services/credentials`) are not used in the visible part of the file.
- `createUser` (users factories) and `givenLocale` (locales factories) seed the user and language rows. Notes and webhook subscriptions are created through the HTTP API.

## Notes
- The locale is addressed by its tag (`/locales/pt-BR`) but versioned by its row `_id`, so its `seed` returns the `_id` as `id`. It is the one resource whose path id is not its `_id`.
- `readyToDelete` and `deleteQuery` are declared, but no visible resource sets `readyToDelete`, and the visible tests do not use `deleteQuery`.
- `edit(n)` for locales makes edits differ by repeating `x` `n` times.
