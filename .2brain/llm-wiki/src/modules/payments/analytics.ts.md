---
source: src/modules/payments/analytics.ts
source_sha256: 6289b5757821d0f48d01578df5ba8b5c83de7d62e2c8b99ad7d2ca32b802ed7a
context_sha256: ebd6a1783f40c1a537bbc60f23ec02f3188a6ab28d5e6526c6016cc6ca35f1cd
generated_at: 2026-12-15T06:23:37.495705+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/analytics.ts

## Purpose
Declares the analytics event names emitted by the payments module and registers them with the analytics port's type map. Controllers import this file directly, so event names type-check at emit sites and a typo is a compile error. The file follows the same pattern as `./audit.ts` does for audit actions.

## Key elements
- `paymentsAnalyticsEvents`: a `const` object mapping event keys to their string names:
  - `PAYMENT_SUCCEEDED` → `'payment_succeeded'`
  - `PAYMENT_DECLINED` → `'payment_declined'`
  - `PAYMENT_RECORDED_OFFLINE` → `'payment_recorded_offline'`
- Module augmentation of `@infrastructure/observability/analytics`: adds a `payments` entry to `AnalyticsEventMap`. Its type is the union of the event-name values above.

## Relationships
- `src/modules/payments/services/offline.ts` is a graph neighbor. The offline event's doc comment describes payments that never went through the provider funnel, which fits that service. The file content doesn't show how, or whether, it uses these names.
- `src/modules/payments/tests/integration/settlement-reports.test.ts` is also a graph neighbor. The content shows no direct interaction.
- The file augments the analytics port at `@infrastructure/observability/analytics`.

## Notes
- `PAYMENT_SUCCEEDED` and `PAYMENT_DECLINED` form the funnel's last gate. Conversion is succeeded / (succeeded + declined), the number a payment provider change would move.
- `PAYMENT_RECORDED_OFFLINE` is deliberately a separate event, not a `PAYMENT_SUCCEEDED` with a flag. Offline payments bypass the provider funnel, and merging them would inflate the card conversion number.
- Naming conventions are documented in `docs/understand/analytics.md#naming`.
