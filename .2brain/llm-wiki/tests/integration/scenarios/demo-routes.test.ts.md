---
source: tests/integration/scenarios/demo-routes.test.ts
source_sha256: 20b0aaf71831583c1914ad7d42f9c8dc1e19fa1c3f0d04ec79b084aadb882daa
context_sha256: 97be45f0cdad9184f194b79d65503345f88661cfc6684f6287a2b1c57706b4f4
generated_at: 2026-12-14T15:48:32.386866+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/scenarios/demo-routes.test.ts

## Purpose
Integration tests for the routes that `installDemo` (`scenarios/support/demo.ts`) adds under `/__test/*`. Most cases mount those routes on a throwaway Express app to exercise the handlers: body validation and the status codes a caller sees. The first case uses the real app to show that a plain `createApp()` without the demo extension answers 404 for `/__test/restore`.

## Key elements
- `mockFailNextEmptyDatabase` – a one-shot `{ armed }` switch. A `jest.mock` of `@scenarios/support/database-snapshot` wraps `emptyDatabase` and `restoreDatabaseCopy`. When armed, whichever is called next rejects once and then disarms. This keeps the failure case independent of which scenarios are already cached. The name must start with `mock` because `jest.mock` is hoisted. An `afterEach` always disarms it.
- `testApp()` – an Express app with a JSON body parser and `installDemo(app, resolveJobs(enabledModules))` only. It is used for handler-level cases.
- `drivableApp()` – mirrors the `src/app.ts` install order: `installSecurity`, `installRequestParsing`, `installRequestContext`, `installDemo`, `installRoutes`, `installErrorHandling`. Building the `shop` scenario drives the real API (login, checkout and so on) against the app that `installDemo` received, so it needs the full API.
- `spentStore(escalation?)` – builds an initialised `rateLimitStore('restore-test', …)` with a 600 000 ms window.
- `attemptRefund(providerRef)` – calls `fakePaymentProvider.refund` directly.
- Test groups:
  - **production has no demo surface**: `api().post('/__test/restore')` returns 404.
  - **`POST /__test/restore`**:
    - An unknown scenario name returns 400 as `application/problem+json`, with an error message naming the scenario.
    - An empty scenario string, or an empty body, is treated as the default `shop` scenario and returns 204. `GET /__test/scenario` then reports `shop`, and products and orders exist.
    - A seed failure returns 500 and leaves the emails outbox empty.
  - **restore and the limiter counters**: restoring resets both flat and escalating rate-limit stores, including lockout and strikes, to a full allowance.
  - **`GET /__test/jobs`**: lists the job lever names, including `reap-orders`, `reap-account-exports` and `sweep-webhook-retries`.
  - **`POST /__test/jobs/:name`**:
    - An unknown job returns 404, and so does an inherited property name such as `constructor`.
    - `reap-orders` scrubs a canceled order whose user was detached past retention. It returns `{ job, result: 1 }` and the order email becomes `anonymized@deleted.invalid`. With nothing due it returns `result: 0`.
  - **`POST /__test/payments/refund-failure`**: sets or lifts (with `reason: null`) a refund failure for an order, and the fake provider's refunds then reject or succeed accordingly. It also covers 404 and 400 cases for the same route (the file excerpt ends partway through this group).

## Relationships
- `scenarios/support/demo.ts` – supplies `installDemo`, the subject under test.
- `scenarios/support/demo-clock.ts` – imports `registerDemoClock` and the `DemoClock` type.
- `scenarios/support/doubles/payments/fake.ts` – `fakePaymentProvider`, used to check that refund failures set through the lever take effect.
- `src/app/security.ts`, `src/app/request-context.ts`, `src/app/routes.ts` and `src/app/error-handling.ts` – the install functions that `drivableApp()` composes.
- `src/kernel/registry.ts` and `src/modules.ts` – `resolveJobs(enabledModules)` supplies the job table passed to `installDemo`.
- `src/infrastructure/http/middlewares/rate-limit-store.ts` – the store used to check that restore resets limiter counters.
- `src/modules/orders/model.ts`, `src/modules/products/model.ts` and `src/modules/payments/model.ts` – the models used to assert on database state.
- `src/modules/orders/tests/factories.ts` and `src/modules/payments/tests/factories.ts` – the factories (`createOrder`, `toOrderItem`, `detachOrderUserId`, `payByCard`) used to arrange order and payment data.
- `@tests/*` helpers (`setupTestDb`, `api`, `emptyFileSandbox`, `setEnvironment`, `asStub`) – test infrastructure.

## Notes
- `@tests/http`'s `api` pulls in the real `src/app.ts`. Importing it registers every enabled module, including `products`' translatables, so the `shop` seed needs no hand-built lookup.
- `shop` seeding uploads a product picture through the real route, so `afterAll(emptyFileSandbox)` cleans up the files.
- `testApp()` is not enough for a `shop` restore: with only `/__test/*` mounted, every flow request the seed makes would get a 404. Those cases use `drivableApp()` and set a 120 s timeout.
