---
source: src/modules/payments/tests/integration/webhook-rate-limit.test.ts
source_sha256: 985966ff1c427aef19aeac7110bf08eeede738942d86ddc8708a7631a328b0ec
context_sha256: 8a5ba77203660311babb69252651cfde0b8c99d968742f3f09dcc5474b4f815c
generated_at: 2026-12-14T13:47:13.413157+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/webhook-rate-limit.test.ts

## Purpose
Integration test of the payment webhook's rate-limit budget over real HTTP. It checks that only refused (forged) deliveries spend the budget, that the budget is tracked per address block (/24), and that a refusal writes no audit row. It mounts the real limiter and the real controller on a small Express app. The property under test belongs to the limiter and controller, not to routing. No database is needed, because a delivery that names no intent applies nothing.

## Key elements
- `CAP` (3): a low limit, injected as `NODE_PAYMENT_WEBHOOK_RATE_LIMIT_MAX`, so it can be crossed in a few requests.
- `loadWebhook()`: uses `withReloadedRateLimits` to import a fresh `rate-limits` module and the `logger` module with the cap set. It registers `fakePaymentProvider` and builds the Express app. The app:
  - sets `trust proxy` to 1, so `X-Forwarded-For` becomes `request.ip`;
  - uses Express's JSON body parser with a `verify` hook that stores `rawBody`;
  - uses `attachLocale`;
  - routes `POST /payments/webhook/:provider` through `webhookLimiter` and then `postPaymentWebhook`.

  It returns `{ app, auditLogger }`.
- `deliver(loaded, address, signed)`: sends one supertest POST to `/payments/webhook/fake`. The signature is either a real `signWebhookPayload` value or the forged `t=1,v1=forged`.
- `inOneBlock(count)`: returns `count` distinct addresses in `203.0.113.x`.
- `statusesOf(...)`: sends deliveries sequentially and collects their statuses, because the budget is order-sensitive.
- Tests in `describe('the payment webhook budget')`:
  - Forgeries rotating addresses inside one /24 give `[400, 400, 400, 429, 429]`.
  - Refusals write no audit row. A spy on `auditLogger.log` is never called, though the last status is 429.
  - Signed deliveries from one address keep returning 204 past the cap.
  - A different block (`198.51.100.9`) is not affected by the spent budget and still gets 400.

## Relationships
- `tests/support/rate-limit-harness.ts`: provides `withReloadedRateLimits`, which reloads the limiter in an isolated module registry with the env cap.
- `src/modules/payments/rate-limits.ts`: supplies `webhookLimiter`, the middleware under test.
- `src/modules/payments/controllers/post-payment-webhook.ts`: the real controller that handles the delivery and refuses forgeries.
- `src/modules/payments/providers/index.ts`: supplies `signWebhookPayload` and `WEBHOOK_SIGNATURE_HEADER`.
- `src/modules/payments/providers/registry.ts`: `registerPaymentProvider` registers the fake provider.
- `scenarios/support/doubles/payments/fake.ts`: provides `fakePaymentProvider`, the double used for the `fake` provider.
- `src/infrastructure/http/middlewares/locale.ts`: `attachLocale` provides the locale that the controller's translated refusal copy needs.
- `src/infrastructure/adapters/logger.ts`: `auditLogger` is imported from the limiter's isolated registry and spied on.

## Notes
- The controller and i18n stay on the original module registry, because i18next is booted there. A fresh registry would leave `t()` without dictionaries.
- The logger must come from the limiter's own isolated registry, since that is the copy its refusals write to. Spying on any other copy would prove nothing.
- The limiter has to be loaded fresh after the cap is set, because `rateLimit()` reads the cap once.
- Each test calls `loadWebhook()`, which gives it a fresh limiter and an independent budget. `afterEach` calls `jest.restoreAllMocks()`.
