---
source: src/modules/orders/tests/unit/own-order.test.ts
source_sha256: b5f4841a723840eeb0821e78c8ecc7314837e29b64e5c57fc5589fcf82243835
context_sha256: 56a251bd471a60b2275a97bc947c451c449d6e5ba5fe11a14f54b5d37e4ddc30
generated_at: 2026-12-14T13:35:28.274250+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/unit/own-order.test.ts

## Purpose
Unit test for `ownOrderFlag` (defined in `src/modules/orders/domain/own-order.ts`). That function produces the audit metadata for a money step taken by the order's own buyer. The test uses no mocks and no database.

## Key elements
- `describe('ownOrderFlag')` has a single test, "flags the caller's own order, and only that".
- The test builds an admin caller whose id is `'me'` with `callerContextAs('admin', 'me')`. It then checks these cases:
  - `ownOrderFlag(me, 'me')` returns `{ ownOrder: true }`.
  - `ownOrderFlag(me, 'someone-else')` returns `{}`.
  - `ownOrderFlag(me, undefined)` returns `{}`, so a missing buyer id is not flagged.
  - `ownOrderFlag(undefined, 'me')` returns `{}`, so a missing caller is not flagged.
  - `ownOrderFlag(systemCallerContext('Locale'), 'system')` returns `{}`, so a system caller is not flagged even when the buyer id is `'system'`.

## Relationships
- `src/modules/orders/domain/own-order.ts` holds `ownOrderFlag`. The test imports it through the domain barrel, `src/modules/orders/domain/index.ts`.
- `tests/support/callers.ts` supplies `callerContextAs`, imported via the `@tests/callers` alias. The test uses it to build a caller context with a given role and id.
- `src/kernel/permissions.ts` supplies `systemCallerContext`, imported via the `@kernel/permissions` alias. The test uses it to build a system caller.

## Notes
- The admin role on `me` does not change the result. Being the order's buyer is what produces the flag, which the `'someone-else'` case shows.
