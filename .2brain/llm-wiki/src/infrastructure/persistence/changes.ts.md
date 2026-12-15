---
source: src/infrastructure/persistence/changes.ts
source_sha256: 14e66f31b84e317cdb2e5a5c2a752924feebb757fc1ca997f78f5a3b3692ef6a
context_sha256: cc3d28793c136df119c687663df8c2a0f39cabf20132efda802878f4a1b73d42
generated_at: 2026-12-15T06:05:28.816687+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/changes.ts

## Purpose
Small helpers for applying an update's change-set to Mongo. In a change-set, `null` means "clear this field." These helpers turn that into the right on-disk result: a cleared optional field is removed with `$unset`, not stored as a literal `null`. The file backs the PUT/PATCH update flow (see `docs/understand/request-flow.md#put-replaces-patch-merges`).

## Key elements
- **`clearedOrValue(value)`**: returns `value` unchanged, or `undefined` if it was `null`. Assigning `undefined` to a path on a hydrated Mongoose document makes `.save()` emit `$unset` for that path.
- **`SetAndUnset`**: interface with optional `$set` (`Record<string, unknown>`) and optional `$unset` (`Record<string, 1>`).
- **`setAndUnset(changes)`**: takes a map of field path to new value, where `undefined` means clear. It puts defined values in `$set` and `undefined` ones in `$unset` (with placeholder value `1`). It returns an object to spread into an update document.

## Relationships
- Used for update and persistence logic by the repositories `src/modules/addresses/repository.ts`, `src/modules/locales/repository.ts`, `src/modules/payments/repository.ts` and `src/modules/webhooks/repository.ts`, and by the services `src/modules/products/services/crud.ts`, `src/modules/users/services/update.ts` and `src/modules/webhooks/services/subscriptions.ts`. These are the modules that apply change-sets to documents.
- Covered by `tests/unit/infrastructure/persistence/changes.test.ts`.

## Notes
- `setAndUnset` leaves out an empty `$set` or `$unset` entirely, because Mongo rejects empty operators. The result can therefore be `{}`.
- `setAndUnset` treats only `undefined` as "clear". A `null` is a normal value there and ends up in `$set`. Pass `null` values through `clearedOrValue` first if they should clear.
- The two helpers serve two different paths: `clearedOrValue` is for assigning to hydrated documents, and `setAndUnset` is for building explicit update operators.
