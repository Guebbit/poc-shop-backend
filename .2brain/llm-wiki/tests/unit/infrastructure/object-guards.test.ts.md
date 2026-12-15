---
source: tests/unit/infrastructure/object-guards.test.ts
source_sha256: 88b81df299045bad6216ddc56729920092d86c55fd637fae61b35200704f11e5
context_sha256: d50b9cbf25d86f43eb9c92ae528e721f9fb07aad8e7bd7b79cf6000042823de3
generated_at: 2026-12-14T16:27:09.559029+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/object-guards.test.ts

## Purpose
Unit tests for the `stripUndefined` and `fillOmittedWithNull` helpers in `@infrastructure/object-guards`. The file header explains why `stripUndefined` matters: a key present with an `undefined` value is treated by Mongoose as "set to nothing", so the schema's `default:` never applies. Stripping those keys lets an unspecified override fall through to the default.

## Key elements
- **`describe('stripUndefined')`**
  - Drops keys whose value is `undefined`.
  - Keeps `null`, `0`, `''` and `false`, since factories may state these deliberately (e.g. `shippingCost: '0.00'`, `active: false`). Only `undefined` means "not specified".
  - Returns `{}` when every value is `undefined`.
  - Does not mutate its input (the key list of the source is unchanged).
- **`describe('fillOmittedWithNull')`**
  - Leaves a present field alone and fills absent declared fields with `null`.
  - Fills every declared field that is missing, and only those.
  - Keeps keys that are not in the declared list (`{ extra: 'x' }` stays, plus `a: null`). The test comment says this pins that the helper does not itself introduce undeclared keys, since change-sets come from a validated body.
  - Does not mutate the body it was given.

## Relationships
- Imports `stripUndefined` and `fillOmittedWithNull` from `src/infrastructure/object-guards.ts` via the `@infrastructure` path alias. That module is the only code under test.

## Notes
- `fillOmittedWithNull(obj, fields)` takes the list of declared field names as its second argument. The tests only cover absent keys, not keys explicitly set to `undefined`.
- The "does not touch a field the schema never declared" test only asserts that existing extra keys are preserved. It does not assert that undeclared keys are dropped.
