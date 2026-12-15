---
source: src/modules/payments/analytics.ts
source_sha256: 6289b5757821d0f48d01578df5ba8b5c83de7d62e2c8b99ad7d2ca32b802ed7a
context_sha256: ee3e1f96c886ae0e53fdef5ce8c2b52d4fabf925ff030d300ebc74d55532b2ac
generated_at: 2026-12-14T13:36:25.899038+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/analytics.ts

## Purpose
Declares the analytics event names the payments module emits and registers them with the analytics port's type map. Controllers import this file directly, so there is no published copy. This follows the same pattern as `./audit.ts` does for audit actions.

## Key elements
- `paymentsAnalyticsEvents`: a `const` object mapping event keys to their string names:
  - `PAYMENT_SUCCEEDED` → `'payment_succeeded'`
  - `PAYMENT_DECLINED` → `'payment_declined'`
  - `PAYMENT_RECORDED_OFFLINE` → `'payment_recorded_offline'`
- Module augmentation of `@infrastructure/observability/analytics`: adds a `payments` entry to `AnalyticsEventMap`. Its type is the union of the event-name values above. An emit of these names therefore type-checks, and a typo does not.

## Relationships
The listed neighbors (`src/modules/payments/services/offline.ts`, `src/modules/payments/services/settlement.ts`, and `src/modules/payments/tests/integration/settlement-reports.test.ts`) are related through the dependency graph. This file doesn't import them, and nothing in its content shows how they use these events. The only external dependency visible here is the augmented `@infrastructure/observability/analytics` module.

## Notes
- `PAYMENT_SUCCEEDED` and `PAYMENT_DECLINED` are the funnel's last gate. Succeeded over (succeeded + declined) is the conversion number a payment provider change would move.
- `PAYMENT_RECORDED_OFFLINE` is a separate event, not a `PAYMENT_SUCCEEDED` with a flag. Offline payments never went through the provider funnel, and folding them in would inflate the card conversion number.
- Naming conventions are documented in `docs/understand/analytics.md#naming`.
