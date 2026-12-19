---
source: src/modules/webhooks/tests/integration/delivery.test.ts
source_sha256: cb17071568c142e98ecc35646102e5141848e73f2587381983d8261a59c7de8a
context_sha256: cc3960f5c3fc57875b961df62217879a4fe05ea505b5f999202646df84d1e26f
generated_at: 2026-12-19T12:27:22.989988+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/integration/delivery.test.ts

## Purpose
End-to-end integration suite for the webhooks delivery pipeline. It runs against a real test database and a real local HTTPS listener that the suite starts and stops itself, not the compose `webhook-tester` service. It covers signed delivery, retry on a 500, auto-disable after sustained failure, replay, and the delivery log recording each step. It is the "seeing it work" check for `docs/modules/webhooks.md`.

## Key elements
- **`jest.mock('node:https')`**: wraps the real `request` and injects the suite's throwaway CA (`TEST_CA_CERT`) into every call. The header comment says `NODE_TLS_REJECT_UNAUTHORIZED` does not work here.
- **`jest.mock('@infrastructure/adapters/ssrf-guard')`**: replaces `resolveSafeOutboundTarget` and keeps the rest of the real module.
  - Targets resolve to the URL's own hostname with a pinned `lookup`.
  - The host `internal.example.test` is rejected with a real `SsrfRefusedError`, so a refused delivery can be read back.
- **`jest.mock('@infrastructure/observability/audit')`**: replaced with `auditPortMock()` from `@tests/ports`. A plain `jest.spyOn` can't redefine the non-configurable namespace getter.
- **`setupTestDb()`**: sets up the database.
- **`disabledFacts`**: collects `webhook.subscription_auto_disabled` domain events. `beforeEach` subscribes through `onDomainEvent` and `afterEach` calls `resetDomainEvents()`.
- **`context`**: a manager caller (`callerAs('manager')`) with `analyticsConsent: false`.
- **Fixtures and helpers**:
  - `createSubscription(url, eventTypes = ['*'])` saves a subscription with one minted ring secret.
  - `createPendingDelivery(subscription, eventType = 'order.paid')` creates a `pending`, attempt-1 delivery and returns a `PendingDeliveryFixture` (`deliveryId`, `eventId`, `eventType`, `occurredAt`, `data`).
  - `repointSubscription` changes a subscription's URL, simulating an endpoint moving or recovering.
  - `backdateFailingStreak` sets `failingSince` to just over `WEBHOOK_MIN_FAILING_MS` ago.
  - `runChainToCompletion(deliveryId)` calls `processDeliveryJob({ deliveryId })` up to `WEBHOOK_MAX_ATTEMPTS` times, until the delivery leaves `pending`.
  - `total()` sums the auto-disabled counter.
  - `attemptsCounted(outcome)` reads the delivery-attempts counter for a `success` or `failure` label.
- **`describe('a successful delivery')`**: starts an HTTPS server that returns 200.
  - Asserts the attempt is counted as a success only.
  - Asserts the `webhook-id`, `webhook-timestamp` and `webhook-signature` headers, with the signature checked by `verifyWebhookSignatureForTest`.
  - Asserts the body is the envelope `{ type, timestamp, data }`.
  - Asserts the delivery row ends as `succeeded` with `responseCode` 200, `attempt` 1 and no `error`.
- Further tests for retry, auto-disable and replay are expected from the header comment. This excerpt does not show them.

## Relationships
- **`src/modules/webhooks/services/index.ts`**: exports `webhooksService`, whose `processDeliveryJob` is the entry point driven by the tests.
- **`src/modules/webhooks/services/deliveries.ts`**: `replay` is imported as `replayDelivery`.
- **`src/modules/webhooks/repository.ts`**: `webhookSubscriptionRepository` and `webhookDeliveryRepository` are used to create and read back rows.
- **`src/modules/webhooks/secrets.ts`**: `mintRingSecret` creates secrets, and `activeRingSecrets` re-derives them for signature verification.
- **`src/modules/webhooks/domain/index.ts`**: supplies `WEBHOOK_MAX_ATTEMPTS`, `WEBHOOK_MAX_CONSECUTIVE_FAILURES` and `WEBHOOK_MIN_FAILING_MS`.
- **`src/modules/webhooks/model.ts`**: supplies the `WebhookSubscriptionDocument` type.
- **`src/modules/webhooks/metrics.ts`**: `webhookDeliveryAttemptsTotal` and `webhookSubscriptionsAutoDisabledTotal` are asserted on.
- **`src/modules/webhooks/events.ts` and `src/kernel/events.ts`**: provide the `WEBHOOK_SUBSCRIPTION_AUTO_DISABLED` constant, `onDomainEvent`, `resetDomainEvents` and `DomainEventMap`.
- **`src/modules/webhooks/audit.ts` and `src/infrastructure/observability/audit.ts`**: `webhooksAuditActions` and `auditPort` are imported. The infrastructure audit port is mocked.
- **`src/modules/webhooks/tests/verify-signature.fixture.ts`**: provides `verifyWebhookSignatureForTest`.
- **`src/kernel/access/tenant.ts`**: provides `DEPLOYMENT_TENANT_ID`.
- **`@tests/*`**: `https-test-server`, `callers`, `ports` and `setup-test-db` are shared test support.

## Notes
- The SSRF guard is mocked on purpose. A local listener is always on loopback, which the real guard refuses. The guard has its own table in `src/modules/webhooks/tests/fuzz/webhook-ssrf.fuzz.test.ts`.
- Auto-disable is time-based, and chains exhaust in well under a second. Tests must therefore backdate `failingSince` with `backdateFailingStreak` instead of waiting.
- Job messages are Claim Check: only `{ deliveryId }`. `claimPending` reads the row's current `attempt`, so retries re-send the same message.
- The audit mock follows the pattern used by `account`'s integration suites.
