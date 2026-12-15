---
source: tests/unit/scenarios/personas.test.ts
source_sha256: bc26e888b10d8fea2fc4babb7adcfb3c890fb26a354a01e2f239f73ca59beccb
context_sha256: 3738f2cf8e1cf98a98866588ad167812a87b9c93c5faa45a8d07d4cdc8643872
generated_at: 2026-12-14T16:35:52.020645+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/personas.test.ts

## Purpose
Unit test that checks the internal consistency of the generated persona scenario data (`shared/scenarios/personas.generated.yaml`, as exposed through `@scenarios/personas-schema`). It cross-checks persona memberships against the generated authorization roles file and enforces a few invariants on the accounts.

## Key elements
- `definedRoles` — a `Set` of `scope:name` strings built by reading and parsing `shared/rules/authorization-roles.generated.yaml` (resolved from `process.cwd()`) with `yaml`.
- `memberships` — every membership of every account in `PERSONA_NAMES`, flattened to `scope:role` strings.
- Test "only grants roles the roles file defines" — every membership must be in `definedRoles`.
- Test "arms an authenticator on exactly the accounts that hold a staff role" — the accounts with `state.authenticator` set must equal, in order, the accounts with at least one membership.
- Test "gives every account its own address and username" — `email` and `username` values must each be unique across all accounts.

## Relationships
- Imports `PERSONA_NAMES` and `personas` from `scenarios/personas-schema.ts` (via the `@scenarios` alias). The tests read account data from `personas`, and `PERSONA_NAMES` supplies the account names to iterate.

## Notes
- The roles file path is relative to `process.cwd()`, so the tests assume they run from the repository root.
- The roles file is read directly from disk, not through the schema module.
- The authenticator test compares arrays with `toEqual`, so it depends on both filters iterating `PERSONA_NAMES` in the same order.
- "Staff role" is inferred from having any membership. The test doesn't inspect role names.
- `describe`, `it` and `expect` are used as globals, with no import from a test framework.
