---
source: src/modules/webhooks/tests/integration/delivery.test.ts
generated_at: 2026-12-14T14:59:13.024033+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/integration/delivery.test.ts

## Purpose
End-to-end integration suite for the webhook delivery pipeline. It runs against a real database and a real local HTTPS listener that the suite starts and stops itself (not the compose `webhook-tester` service). It covers signed delivery, retry after a 500, auto-disable after sustained failure, replay, and the delivery log recording each step. It backs the "seeing it work" section of `docs/modules/webhooks.md`.

## Key elements
- **`jest.mock('node:https')`**: wraps the real `request` to inject the suite's throwaway CA (`TEST_CA_CERT`) into every call.
- **`jest.mock('@infrastructure/adapters/ssrf-guard')`**: replaces `resolveSafeOutboundTarget` so loopback hosts pass, with a pinned `lookup`. The host `internal.example.test` is rejected with a real `SsrfRefusedError`, so a refused delivery can be read back.
- **`jest.mock('@infrastructure/observability/audit')`**: swapped for `auditPortMock()` from `@tests/ports`.
- **`setupTestDb()`**: sets up the test database.
- **`disabledFacts` plus `beforeEach`/`afterEach`**: subscribe to `WEBHOOK_SUBSCRIPTION_AUTO_DISABLED` domain events, collect them, and call `resetDomainEvents()` after each test.
- **`context`**: a manager caller (via `callerAs('manager')`) with `analyticsConsent: false`.
- **`createSubscription(url, eventTypes?)`**: saves a subscription with one ring secret from `mintRingSecret()`.
- **`createPendingDelivery(subscription, eventType?)`**: creates a `pending`, attempt-1 delivery row. It returns a `PendingDeliveryFixture` with the id, event id, type, timestamp and data. The job message is just `{ deliveryId }` (Claim Check).
- **`repointSubscription(id, url)`**: changes a subscription's URL to simulate an endpoint moving or recovering.
- **`backdateFailingStreak(id)`**: sets `failingSince` older than `WEBHOOK_MIN_FAILING_MS`, because auto-disable is time-based.
- **`runChainToCompletion(deliveryId)`**: calls `processDeliveryJob` up to `WEBHOOK_MAX_ATTEMPTS` times until the delivery leaves `pending`.
- **`total()`** and **`attemptsCounted(outcome)`**: read the auto-disabled and delivery-attempt Prometheus counters.
- **`describe('a successful delivery')`**: starts an HTTPS test server that returns 200 per test. The visible tests check:
  - the attempt is counted as a success only;
  - the request arrives with `webhook-id`, `webhook-timestamp` and a valid `webhook-signature`;
  - the body is the Standard Webhooks envelope `{ type, timestamp, data }`;
  - the delivery row is `succeeded` with `responseCode` 200 and `attempt` 1.

## Relationships
- **`webhooks/services`** (`services/index.ts`) and **`services/deliveries`** (`replay`): the code under test. The suite calls `processDeliveryJob` through the service exported from `services/index.ts`.
- **`webhooks/repository`**: creates and reads subscription and delivery rows, and is used by the fixtures.
- **`webhooks/secrets`**: `mintRingSecret` and `activeRingSecrets` supply the signing secrets.
- **`verify-signature.fixture.ts`**: verifies the received signature.
- **`webhooks/domain`**: supplies `WEBHOOK_MAX_ATTEMPTS`, `WEBHOOK_MAX_CONSECUTIVE_FAILURES` and `WEBHOOK_MIN_FAILING_MS`.
- **`webhooks/model`**: the `WebhookSubscriptionDocument` type.
- **`webhooks/events`** and **`@kernel/events`**: the auto-disabled event and the `onDomainEvent`/`resetDomainEvents` helpers.
- **`webhooks/metrics`**: counters asserted on.
- **`webhooks/audit`** and **`infrastructure/observability/audit`**: audit actions and the mocked audit port.
- **`kernel/access/tenant`** and **`tests/support/callers`**: tenant id and caller helpers.
- **`src/modules/account/services/two-factor-lockout.ts`**: no visible use in the shown portion. The mock comment says the `account` integration suites use the same pattern.

## Notes
- The SSRF guard is mocked on purpose. A local listener is on loopback, which the real guard always refuses. The guard has its own table in `src/modules/webhooks/tests/fuzz/webhook-ssrf.fuzz.test.ts`.
- The suite injects its own CA through the `node:https` mock because `NODE_TLS_REJECT_UNAUTHORIZED` does not work here (see `https-test-server.ts`).
- The audit port is replaced with `jest.mock` because `jest.spyOn` cannot redefine the non-configurable getter on a CommonJS namespace import.
- Chains exhaust in well under a second, so auto-disable tests must backdate `failingSince` rather than wait.
- `runChainToCompletion` resends the same `{ deliveryId }` each round. `claimPending` reads the row's current `attempt`, so no attempt tracking is needed.
