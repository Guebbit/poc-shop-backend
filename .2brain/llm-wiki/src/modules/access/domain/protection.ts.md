---
source: src/modules/access/domain/protection.ts
source_sha256: 70c46d140244c801fe5901c24ab3862b0521427484a9235574220bf7d6044475
context_sha256: 2e99e98ef84dcf50f6b37c20a684eaeb75a81274a9ebacd93447414623237e4e
generated_at: 2026-12-14T11:22:36.246119+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/domain/protection.ts

## Purpose
Holds the pure rule for protecting staff accounts: may a caller change a given account? It does no I/O. The data it needs is looked up elsewhere, in `src/modules/access/services/protection.ts`. It exists so the rule is written in exactly one place.

## Key elements
- `mayChangeAccount(caller, account): boolean`
  - `caller` is `{ holdsAssignRole }`.
  - `account` is `{ holdsStaffRole }`.
  - It returns `!account.holdsStaffRole || caller.holdsAssignRole`.
  - A caller may change an account that holds no staff role. If the account does hold one, the caller needs `assign:Role`.

## Relationships
- `src/modules/access/services/protection.ts`: its `canChangeAccount` performs the lookup, then calls `mayChangeAccount`.
- `src/modules/users/services/actions.ts`: `users` calls it for a whole page of rows after one batched lookup.
- `src/modules/access/domain/index.ts`: the domain's index file, so this is presumably where the rule is exposed.
- `src/modules/access/tests/unit/protection.test.ts`: the unit tests for the rule.

## Notes
- The caller's own account gets no special case. A key shares its minter's id, so an "own account" exemption would let a key act on its minter.
- Further background is in `docs/modules/access.md#protecting-people`.
