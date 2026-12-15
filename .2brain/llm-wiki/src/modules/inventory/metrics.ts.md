---
source: src/modules/inventory/metrics.ts
source_sha256: 2464042f1dc6e55a244ebce1b7b39437906cac88fd9e6cef250714897fd2dee4
context_sha256: 6fa9ee8b9279ebf2c9cce50b42c8386da570cb0a0c93614885a8ce2b738ca841
generated_at: 2026-12-14T12:38:43.149112+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/metrics.ts

## Purpose
Declares the Prometheus gauges that the inventory module owns, and registers them on the shared `metricsRegistry`. They live in the module rather than in `infrastructure`, following the same convention as `src/modules/account/metrics.ts`. Each gauge is computed at scrape time through `collect`, so values are read fresh from the repositories and services whenever Prometheus scrapes.

## Key elements
- `_productsLowStockTotal` (`products_low_stock_total`): number of products whose available units are at or under the low-stock threshold. It sets its value from `inventoryService.lowStockCount()`. It counts availability, not on-hand units, so a product whose stock is all reserved still counts as low.
- `_inventoryReservedUnitsTotal` (`inventory_reserved_units_total`): units held by open reservations across the catalogue. It sets its value from `stockLevelRepository.sumReserved()`.
- `OVERDUE_HOLD_GRACE_MS`: constant for 10 minutes, which is twice the 5-minute sweep interval defined in `docker/crontab`.
- `_inventoryOverdueHolds` (`inventory_overdue_holds`): holds still `held` more than the grace period past their deadline. It sets its value from `reservationRepository.countHeldPastDeadline(now - OVERDUE_HOLD_GRACE_MS)`.

The file has no exports. Each gauge is bound to an unused underscore-prefixed variable, because constructing a `Gauge` with `registers: [metricsRegistry]` is what registers it.

## Relationships
- `src/infrastructure/observability/metrics-registry.ts`: supplies `metricsRegistry`, the registry all three gauges register on.
- `src/modules/inventory/repository.ts`: supplies `stockLevelRepository` (`sumReserved`) and `reservationRepository` (`countHeldPastDeadline`).
- `src/modules/inventory/services/index.ts`: supplies `inventoryService`, whose `lowStockCount()` feeds the low-stock gauge.
- `src/modules/inventory/module.ts` and `src/modules/inventory/tests/integration/service.test.ts` are graph neighbors, but this file's content shows no direct interaction with either.

## Notes
- The overdue-holds gauge is read from Mongo at scrape time because the reservation sweep runs as a one-shot job in the `cron` container, which Prometheus never scrapes. A counter incremented there would not be visible.
- A hold the sweep cannot expire keeps its units reserved. It also appears in `inventory_overdue_holds` on every tick until it is fixed manually. See `docs/modules/inventory-reservations.md#when-a-hold-keeps-failing-to-expire`.
- A steadily rising `inventory_reserved_units_total` with flat sales suggests holds are never resolved. Possible causes are abandoned checkouts the sweep isn't reaching, or a payment integration that has stopped confirming.
- `lowStockCount` also applies the `products` module's visibility rule. See that function's docblock.
- Further background is in `docs/modules/inventory.md#the-pipeline`.
