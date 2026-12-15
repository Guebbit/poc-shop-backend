---
source: src/modules/cart/services/clamp.ts
source_sha256: 5500579b5cf752be290de0a763afe9ead722e0bd565e0ccd2e6092e90d6c9461
context_sha256: bdfd72fbc231250389e682b90ca54d67d6035fc1a7c6698d1934d00ec96be798
generated_at: 2026-12-14T12:20:49.339863+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/services/clamp.ts

## Purpose
Service-layer stock clamping for a cart write. It wraps the domain rule `clampToStock` and adds two things: the wire-format `CartWarning` and an info-level server log, so a clamp is visible on the server as well as to the client.

## Key elements
- `ClampedLine` — interface `{ quantity: number; warning?: CartWarning }`. It holds what the line has after the clamp, plus a warning when that is less than what was requested.
- `stockWarning(productId, code, requested, resulting, quantityAvailable)` — logs an info entry ("Cart write clamped to the stock that can be bought"). It returns `{ code, productId, requested, resulting }` as a `CartWarning`. `quantityAvailable` is only logged and is not part of the returned warning.
- `clampLine(productId, wanted, held, quantityAvailable)` — calls the domain `clampToStock(wanted, held, quantityAvailable)`. If the domain returns no `code`, it returns `{ quantity }`. Otherwise it returns `{ quantity, warning }`, with the warning built by `stockWarning`. Here `held` is the current line quantity (`0` for none), and an `undefined` `quantityAvailable` means no limit.

## Relationships
- `../domain` (`index.ts`, with the rule in `stock.ts`) — supplies `clampToStock` and the `StockWarningCode` type. The decision logic lives there, and this file only translates the outcome.
- `src/types/index.ts` — supplies the `CartWarning` type.
- `src/infrastructure/adapters/logger.ts` — supplies the `logger` used by `stockWarning` for the clamp log line.
- `items.ts` and `merge.ts` (sibling services) — they are graph neighbors, presumably the callers that clamp lines on cart writes. Their code isn't shown here.

## Notes
- The module doc links to `docs/modules/cart.md#stock-checked-in-three-places`. Stock is checked in three places, and this file is one of them.
- The log happens inside `stockWarning`, so a warning is only created, and the log line only written, when a clamp actually happened.
