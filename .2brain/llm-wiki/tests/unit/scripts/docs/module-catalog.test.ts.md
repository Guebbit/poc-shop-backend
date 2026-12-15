---
source: tests/unit/scripts/docs/module-catalog.test.ts
source_sha256: 6221eea3175a5ffb27306f0c94c20fb234c379f37c67d64c329f1a27a7466745
context_sha256: b9929900bafb4bf143213fbd8e2fa3a2ede3ff4a9ceffdb6ab397cf8c30038c2
generated_at: 2026-12-14T16:43:26.923202+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/docs/module-catalog.test.ts

## Purpose
Unit tests for the module-catalogue helpers in `scripts/docs/module-catalog.ts`. They check how a list of module entries is rendered into a Markdown module list, turned into a docs sidebar, and how a docs page is assigned to its owning module.

## Key elements
- **`entry(over)`**: local factory that builds a `CatalogEntry` with defaults (`tier: 'core'`, `subdomain: 'generic'`, a generated summary, no pages). Only `name` is required.
- **`CATALOGUE`**: fixture with `orders` and `cart` (tier `shop`), `feedback` (core), and `account` (core, with one deeper page `account-sessions` titled "Sessions").
- **`renderModuleList` tests**:
  - Core comes before the "Demo shop" group.
  - Modules inside a group are alphabetical.
  - An entry renders as ``- [`account`](./account.md) — account summary. Deeper: [Sessions](./account-sessions.md).``
  - A tier with no modules is omitted, so no empty heading appears.
- **`moduleSidebar` tests**:
  - The top-level sections are `Overview`, `Core`, `Demo shop`, in that order.
  - A module's deeper pages are nested as `items` under it, with links like `/modules/account-sessions`.
  - A module with no deeper pages has no `items` key.
- **`pageOwner` tests**:
  - A page goes to the longest module name it starts with (`shop-tasks-notices` → `shop-tasks`, `shop-hours` → `shop`).
  - A module's own page (`shop-tasks`) and a page that matches no module (`start`) are both asserted with `toBeUndefined()`.

## Relationships
- Imports `moduleSidebar`, `pageOwner`, `renderModuleList` and the `CatalogEntry` type from `scripts/docs/module-catalog.ts`, which is the code under test.
- `tests/unit/scripts/ops/reencrypt.test.ts` is a neighbor in the graph. This file does not import or reference it.

## Notes
- The first-line comment marks the `docs/…` strings in this file as checker inputs, not real citations. A docs citation checker presumably skips them.
- The tests exercise pure functions only: no filesystem access and no mocks.
