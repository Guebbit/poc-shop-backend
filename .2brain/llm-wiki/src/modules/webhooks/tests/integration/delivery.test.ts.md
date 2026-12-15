---
source: src/modules/webhooks/tests/integration/delivery.test.ts
source_sha256: cb17071568c142e98ecc35646102e5141848e73f2587381983d8261a59c7de8a
context_sha256: bd58cd0fc5b0418a8fe68653824ebb52f99f95983a2ab340a412e6b0f24c2ef0
generated_at: 2026-12-15T06:35:06.399463+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/integration/delivery.test.ts

## Purpose
End-to-end integration suite for the webhook delivery pipeline. It runs against a real test database and a real local HTTPS listener that the suite starts and stops itself (via `startHttpsTestServer`). It does not use the compose `webhook-tester` service. It covers these behaviors: a delivery arrives signed, a 500 produces a retry, sustained failure auto-disables the subscription, replay re-sends, and the delivery log records each step. It backs the "seeing it work" section of `docs/modules/webhooks.md`.

## Key elements
- **`jest.mock('node:https')`**: wraps the real `request` and injects the suite's throwaway CA (`TEST_CA_CERT`) into every call. The file says `NODE_TLS_REJECT_UNAUTHORIZED` does not work here.
- **`jest.mock('@infrastructure/adapters/ssrf-guard')`**: replaces `resolveSafeOutboundTarget` so loopback hosts resolve to themselves with a pinned `lookup`. The host `internal.example.test` is rejected with a real `SsrfRefusedError('unsafe-address', …)`, so a refused delivery can be read back.
- **`jest.mock('@infrastructure/observability/audit')`**: replaced with `auditPortMock()` from `@tests/ports`, because `jest.spyOn` can't redefine the namespace getter.
- **`setupTestDb()`**: sets up the test database.
- **`disabledFacts`**: collects `webhook.subscription_auto_disabled` domain events. A `beforeEach` registers the listener and an `afterEach` calls `resetDomainEvents()`.
- **`context`**: a manager caller (`callerAs('manager')`) with `analyticsConsent: false`.
- **`createSubscription(url, eventTypes = ['*'])`**: saves a subscription with one minted ring secret for `TEST_TENANT_ID`.
- **`createPendingDelivery(subscription, eventType)`**: creates a `pending`, attempt-1 delivery row. It returns a `PendingDeliveryFixture` (`deliveryId`, `eventId`, `eventType`, `occurredAt`, `data`) for wire-body and signature assertions.
- **`repointSubscription(id, url)`**: changes a subscription's URL to simulate an endpoint moving or recovering.
- **`backdateFailingStreak(id)`**: sets `failingSince` to older than `WEBHOOK_MIN_FAILING_MS`, so the time-based auto-disable can trigger without waiting.
- **`runChainToCompletion(deliveryId)`**: calls `processDeliveryJob({ deliveryId })` up to `WEBHOOK_MAX_ATTEMPTS` times, until the delivery leaves `pending`.
- **`total()`** and **`attemptsCounted(outcome)`**: read the `webhookSubscriptionsAutoDisabledTotal` and `webhookDeliveryAttemptsTotal` counters.
- **`describe('a successful delivery')`** (the visible part): starts a server that returns 200. One test checks that the success counter rises by one and the failure counter doesn't change. Another checks the `webhook-id` and `webhook-timestamp` headers, verifies the signature with `verifyWebhookSignatureForTest` against `activeRingSecrets`, and checks the Standard Webhooks body `{ type, timestamp, data }`. It also checks that the delivery log row shows `succeeded`, `responseCode` 200, `attempt` 1 and no `error`.

## Relationships
- **`@modules/webhooks/repository`**: `webhookSubscriptionRepository` and `webhookDeliveryRepository` create fixtures and read back state.
- **`@modules/webhooks/services`** (`src/modules/webhooks/services/index.ts`): `webhooksService` is the main code under test; its `processDeliveryJob` is called to drive deliveries.
- **`@modules/webhooks/services/deliveries`**: provides `replay`, imported as `replayDelivery`.
- **`@modules/webhooks/secrets`**: `mintRingSecret` creates the secret, and `activeRingSecrets` re-derives the plaintext for signature checks.
- **`src/modules/webhooks/tests/verify-signature.fixture.ts`**: `verifyWebhookSignatureForTest`.
- **`@modules/webhooks/domain`**: supplies `WEBHOOK_MAX_ATTEMPTS`, `WEBHOOK_MAX_CONSECUTIVE_FAILURES` and `WEBHOOK_MIN_FAILING_MS`.
- **`@modules/webhooks/model`**: the `WebhookSubscriptionDocument` type.
- **`@modules/webhooks/events`** and **`@kernel/events`**: the `WEBHOOK_SUBSCRIPTION_AUTO_DISABLED` constant, `onDomainEvent`, `resetDomainEvents` and `DomainEventMap`.
- **`@modules/webhooks/metrics`**: the two counters asserted on.
- **`@modules/webhooks/audit`** and **`@infrastructure/observability/audit`**: `webhooksAuditActions` and the mocked audit port.
- **`@kernel/access/tenant`**: imports `DEPLOYMENT_TENANT_ID`.
- **`tests/support/callers.ts`**: `callerAs` and `TEST_TENANT_ID`.
- **`src/modules/account/services/two-factor-lockout.ts`**: listed as a graph neighbor, but no use of it appears in the visible part of the file.

## Notes
- The SSRF guard is mocked on purpose. Its real behavior is covered in `src/modules/webhooks/tests/fuzz/webhook-ssrf.fuzz.test.ts`, and a local listener is always on loopback, which the real guard refuses.
- Signing, the real TLS request, retry scheduling, auto-disable and replay all run unmocked.
- Auto-disable is time-based. Real chains in this suite finish in under a second, so tests backdate `failingSince` instead of waiting.
- The job message is Claim Check style, `{ deliveryId }` only. `claimPending` reads the row's current `attempt`, so the same message can be re-sent on every round.
- Counter assertions compare against a "before" snapshot rather than absolute values.
