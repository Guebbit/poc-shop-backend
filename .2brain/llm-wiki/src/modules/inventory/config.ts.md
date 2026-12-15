---
source: src/modules/inventory/config.ts
source_sha256: e7adeffc10aeff80e01847fd7e373b597edcaa40150780c81d058a018d6aa8ae
context_sha256: 0e374bde85ee913901cfff523ef618d743bcd52f6ec6f6585deb2fd1ee5014ee
generated_at: 2026-12-14T12:38:11.624064+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/config.ts

## Purpose
Declares the tunable stock settings for the inventory module (reservation hold time and low-stock mark) and exposes them through small accessor functions. Values are read per call rather than captured at import, so tests can vary them per case. The environment is fixed at process start, so a deployment changes them by restarting.

## Key elements
- `inventoryConfig`: result of `defineConfig({ name: 'inventory', shape: {...} })`. Called as a function to get the current values. Its shape has two integer fields:
  - `NODE_RESERVATION_TTL_MINUTES`: `int`, default `15`, min `0`.
  - `NODE_LOW_STOCK_THRESHOLD`: `int`, default `5`, min `0`.
- `reservationTtlMinutes()`: returns `NODE_RESERVATION_TTL_MINUTES`, the number of minutes a hold survives without payment.
- `lowStockThreshold()`: returns `NODE_LOW_STOCK_THRESHOLD`, the availability at or under which a product wants restocking.

## Relationships
- `src/infrastructure/config/define.ts`: supplies `defineConfig`, which builds `inventoryConfig`.
- `src/infrastructure/config/fields.ts`: supplies the `int` field helper used for the shape.
- `src/modules/inventory/services/reserve.ts` and `src/modules/inventory/services/levels.ts`: neighbors in the dependency graph. The file's comments describe the TTL as stamped at reserve time and the threshold as read by two places that count different populations. The file does not name its consumers, so check those files to confirm which accessor each one uses.
- `src/modules/inventory/module.ts`: a graph neighbor. The file shows no direct interaction with it.

## Notes
- The TTL is stamped at reserve time. A change applies to new checkouts and does not alter holds already made.
- The low-stock threshold is read by two places that count different populations. The stock board spans the whole catalogue and the gauge covers only public products. Their counts are expected to differ.
- Call the accessors at use time rather than caching their results, so the per-call reads stay effective.
- The module doc points to `docs/modules/inventory.md#the-story` for background.
