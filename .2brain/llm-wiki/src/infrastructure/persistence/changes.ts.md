---
source: src/infrastructure/persistence/changes.ts
source_sha256: 14e66f31b84e317cdb2e5a5c2a752924feebb757fc1ca997f78f5a3b3692ef6a
context_sha256: e6a60d41c8c3fd36f962f81ca67c6ec2e394c0c9c7f2f1831355e93c588d5b31
generated_at: 2026-12-14T11:10:59.814982+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/changes.ts

## Purpose
Helpers for applying an update's change-set to a Mongoose document or to a raw Mongo update. A change-set uses `null` to mean "clear this field". This file converts that into what Mongoose and Mongo need: an `undefined` assignment on a hydrated document (so `.save()` emits `$unset`), or explicit `$set`/`$unset` operators.

## Key elements
- `clearedOrValue(value)`: returns `value` unchanged, or `undefined` if it was `null` (via `?? undefined`). Assigning the result to a hydrated document's path makes `.save()` emit `$unset` rather than store a literal `null`.
- `SetAndUnset` (interface): the `$set` and `$unset` halves of one Mongo update. Both are optional. `$unset` maps paths to `1`, Mongo's placeholder value.
- `setAndUnset(changes)`: takes a map of field path to new value. Fields holding a value go into `$set`. Fields holding `undefined` go into `$unset`. A half with no entries is omitted from the result, because Mongo rejects an empty `$set` or `$unset`. The result can be spread into an update document.

## Relationships
The file has no imports. It is a leaf utility. The neighbors listed for it are the repositories for addresses, locales, orders, payments and webhooks, the products CRUD service, the users update service, and the webhook subscriptions service. They sit in the persistence and service layers that apply update change-sets, and `tests/unit/infrastructure/persistence/changes.test.ts` is its unit test. The file's own code does not show which neighbor calls which helper.

## Notes
- Two different conventions are in play. `null` is the change-set's "clear" marker, handled by `clearedOrValue`. `undefined` is the "clear" marker for `setAndUnset`. Convert `null` to `undefined` first if you feed a null-bearing change-set into `setAndUnset`.
- `setAndUnset` treats only `undefined` as a clear. `null` values, if passed, would land in `$set`.
- The module header links to `docs/understand/request-flow.md#put-replaces-patch-merges` for the PUT and PATCH semantics.
