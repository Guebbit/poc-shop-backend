---
source: src/modules/users/friends/orders.ts
source_sha256: 2f970dd3139ed0de756f2c3a422180dcb96cfa424a1bb0f9bedff540048f6ab4
context_sha256: 2430dc164fec40b35a2ec4cfa83a98d82408d05ddd06c651826b14619eb64919
generated_at: 2026-12-14T14:35:26.687680+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/friends/orders.ts

## Purpose
This file is the "friend" entry point that lets the `orders` module call one step from `users`: the shared opening for staff actions on an account. Placing and lifting a purchase hold counts as a staff act on an account, so it needs the same opening as any other: the account must exist, and a caller with a staff role may manage it.

## Key elements
- `withClearedAccount` — re-exported from `../services/cleared-account`. This file defines no logic of its own.

## Relationships
- `src/modules/users/services/cleared-account.ts` — the source of `withClearedAccount`, which this file re-exports.
- `src/modules/orders/services/purchase-hold-records.ts` — the `orders` consumer. The header says `orders` places and lifts purchase holds, so this is likely where the export is used, but the import itself isn't visible here.

## Notes
- It is deliberately not part of the `users` public API. A sibling module that loaded the account without this step would skip the staff-role protection, so the check stays in one copy.
- Only `orders` may import this file, and lint enforces that.
- The file's header links to `docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel` for the surrounding design rationale.
