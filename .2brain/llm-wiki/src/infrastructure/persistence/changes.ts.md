---
source: src/infrastructure/persistence/changes.ts
source_sha256: 14e66f31b84e317cdb2e5a5c2a752924feebb757fc1ca997f78f5a3b3692ef6a
context_sha256: e6a60d41c8c3fd36f962f81ca67c6ec2e394c0c9c7f2f1831355e93c588d5b31
generated_at: 2026-12-19T11:03:58.199217+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/changes.ts

## Purpose
Helpers for applying an update's change-set to Mongo/Mongoose. A `null` in a change-set means "clear this field", and a cleared optional field is stored as an unset path, not a literal `null`. This file converts between those representations for both hydrated documents (`.save()`) and raw update documents.

## Key elements
- **`clearedOrValue(value)`** returns `value ?? undefined`, so `null` becomes `undefined`. Assigning `undefined` to a hydrated document path makes `.save()` emit `$unset` for it.
- **`SetAndUnset`** is an interface with optional `$set` (`Record<string, unknown>`) and optional `$unset` (`Record<string, 1>`). A half with nothing in it is absent.
- **`setAndUnset(changes)`** splits a map of field path to value into `$set` (defined values) and `$unset` (`undefined` values, each mapped to `1`). It omits an empty half, so the result can be spread into an update document.

## Relationships
The neighbor list shows the repositories (addresses, locales, orders, payments, webhooks), the products CRUD service, the users update service and the webhook subscriptions service as dependents of this file. This page doesn't show their code, so it doesn't describe how each one uses these helpers. `tests/unit/infrastructure/persistence/changes.test.ts` is the unit test for this module.

## Notes
- The two helpers use different conventions. `clearedOrValue` takes `null` as "clear" and returns `undefined`. `setAndUnset` takes `undefined` as "clear", so `null` values would go to `$set`.
- Empty halves are omitted on purpose, because Mongo rejects an empty `$set` or `$unset`.
- The module doc links to `docs/understand/request-flow.md#put-replaces-patch-merges` for the PUT and PATCH semantics.
