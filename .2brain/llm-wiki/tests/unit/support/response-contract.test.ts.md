---
source: tests/unit/support/response-contract.test.ts
source_sha256: 8175f25f9ae52a0de0e352aa6bed67d2042c02fa22449e5bdda609fec719f6be
context_sha256: 0c90c8dd8760141f4ecc12e8d9543a6033f680c824c0346aadb252acef0bca03
generated_at: 2026-12-14T16:53:08.993387+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/support/response-contract.test.ts

## Purpose
Unit tests for two helpers from the shared response-contract test support module (`@tests/response-contract`): `nullPathsIn` and `isPackedRuleOperand`. They pin down how API response bodies are scanned for `null` values and which `null`s are tolerated as legitimate "packed rule" operands in session-related responses.

## Key elements
- **`describe('nullPathsIn')`** – verifies that the function returns dotted paths to every `null` in a body:
  - returns `[]` when there is no null (empty strings, `0`, `false`, and `{}` don't count);
  - top-level key, e.g. `['a']`;
  - nested paths through objects and arrays, e.g. `items.0.metadata.changes.x.to`;
  - a body that is itself `null` is reported as `'(body)'`.
- **`describe('isPackedRuleOperand')`** – takes `(operationId, path)` and returns whether a null at that path is an allowed packed-rule operand. Cases covered:
  - allowed: `abilities.<rule>` on `refreshToken`; `account.abilities.<rule>` on `login`, `loginTwoFactor`, `loginRestore`, `getAccount`; and the platform list (`abilities.platform.3.2.deletedAt` on `getAccount`);
  - refused: the same shapes on a non-session operation such as `listAuditLogs` (including `items.0.metadata.abilities...`);
  - refused: any condition field other than `deletedAt` (e.g. `userId`), and paths going deeper than `deletedAt` (`deletedAt.x`);
  - refused: nulls outside the packed-rule conditions even on a session answer (`account.abilities.grantableRoles.0`, `account.imageUrl`).
- The sample rule path used is `tenant.0.2.deletedAt` (tenant list, rule index, condition index, field).

## Relationships
- Imports `nullPathsIn` and `isPackedRuleOperand` via the `@tests/response-contract` alias, which corresponds to the neighbor `tests/support/response-contract.ts`. This test file exercises that module directly and has no other dependencies.

## Notes
- The allowed operation IDs are hard-coded by the tests: `refreshToken` uses top-level `abilities`, while `login`, `loginTwoFactor`, `loginRestore` and `getAccount` use `account.abilities`. The `getAccount` platform-list case uses top-level `abilities.platform`.
- Only `deletedAt` is accepted as a null condition field, so any other null in a rule is still treated as a contract violation.
