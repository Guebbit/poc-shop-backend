---
source: src/modules/products/tax.ts
source_sha256: 384302959d5e8c44fc4a2c515e72c382d3c46527cb414c444e9bb8358377f691
context_sha256: f7ff05f0f1ad26cddf181e602f95fe534309ff5e731899cd95f737d68aeaa12a
generated_at: 2026-12-19T12:05:35.537646+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tax.ts

## Purpose
Resolves a product's tax class into the decimal VAT rate it is currently charged. It lives in the products module because the class-to-rate lookup belongs to the catalogue, not to any single order. `orders` freezes whatever this returns and does not decide it.

## Key elements
- `TaxClass`: type alias, `NonNullable<Product['taxClass']>`. It mirrors the contract's `TaxClass`, the values a product's `taxClass` may hold.
- `RateType`: type alias, `NonNullable<Product['rateType']>`. It mirrors the contract's `RateType`. It is never resolved into anything. It is frozen onto an order line as-is, and an invoice reads it straight from that freeze.
- `resolveTaxRate(taxClass = 'standard')`: returns `Promise<number>`, the decimal rate (e.g. `0.22` for 22%).
  - It calls `taxRulesService.rateFor(taxClass, new Date())`, so the rate is the one in force today.
  - An omitted class is treated as `standard`, so the result is always a real number.
  - It throws `Error('No VAT rate is in force for "<class>"')` when `rateFor` returns `undefined`.

## Relationships
- `src/modules/tax-rules/index.ts`: imports `taxRulesService` from here. This is the source of the dated per-class rates. The `src/modules/tax-rules/services/index.ts` neighbor is the service layer behind it.
- `src/types/index.ts`: supplies `Product`, from which `TaxClass` and `RateType` are derived.
- `src/modules/orders/services/snapshot.ts`: freezes the resolved rate onto order lines. It carries `RateType` through unchanged, and invoices read it from that snapshot.
- `src/modules/orders/services/place.ts`: an order-side neighbor in the graph. The file itself says orders consume the rate and do not decide it.
- `src/modules/products/index.ts`: the products module entry point, a graph neighbor of this file.
- `src/modules/products/tests/integration/tax.test.ts`: the integration test for this file.

## Notes
- An unset rate is an error, not a fallback to zero. Callers need to handle the rejection when the shop has not configured a rate for a class.
- The rate is looked up as of `new Date()`. It is the current rate, not a historical one. Past rates are preserved only because orders freeze the value.
