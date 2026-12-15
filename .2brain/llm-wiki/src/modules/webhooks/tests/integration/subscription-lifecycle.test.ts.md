---
source: src/modules/webhooks/tests/integration/subscription-lifecycle.test.ts
source_sha256: 97486462250d64b9af13f18fec90dc971ad93b164a7840d78ea8a0e721e52d00
context_sha256: 3cc42a8046a9d9c264e62956c862c5e485c89bea9a1393a7f4a6c80114e3953e
generated_at: 2026-12-14T15:00:21.575956+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/integration/subscription-lifecycle.test.ts

## Purpose
Integration test suite that exercises the webhook subscription service (`services/subscriptions`) end to end against a real test database. It covers listing, create refusals, update rules, secret ring operations, and removal. It pins these outcomes at the service layer because the HTTP-level contract suite is not part of the mutation ruler. The SSRF guard is replaced here, since its own test table lives in `tests/fuzz/`.

## Key elements
- **`jest.mock('@infrastructure/adapters/ssrf-guard')`**: keeps the real module but overrides `resolveSafeOutboundTarget`. It records every URL in `mockChecked`, rejects hostname `internal.example.test` (`REFUSED_HOST`) with `SsrfRefusedError('unsafe-address', ...)`, and resolves any other host to `203.0.113.9`.
- **`jest.mock('@infrastructure/observability/audit')`**: replaced wholesale with `auditPortMock()` from `@tests/ports`, because `recordAudit` closes over its own module's `emitAuditEvent` and a spy would miss it. `mockEmitAuditEvent` is the typed handle on that emitter.
- **Lifecycle hooks**: `setupTestDb()` provides the DB. `beforeEach` clears `mockChecked` and the audit mock, registers the catalogue with `['users']`, and silences the logger's `warn`. `afterEach` resets the catalogue to `[]` and restores mocks.
- **Helpers**:
  - `context`: an admin tenant caller with `analyticsConsent: false`.
  - `auditedAs(action)`: filters emitted audit events by action.
  - `outsideTheEnum(...names)`: casts strings to `WebhookEventFilter[]` so tests can reach the service's own validation.
  - `subscribe(url?, eventTypes?)`: creates a subscription through the service, or throws if it was refused.
  - `stored(id)`, `ringIds(id)`, `read(id, key)`: read the stored row, its secret ring ids (oldest first), or one field back from the repository.
- **Visible `describe` blocks**:
  - `listing`: covers tenant isolation, newest-first order, the `enabled` filter, the `autoDisabled` filter (manual pause vs. failure guard), the `sort` option, and per-row `actions` flags (a read-only caller gets all `false`).
  - `reading one`: `getById` returns the subscription for the caller's own tenant. It returns `undefined` for an unknown id or another tenant's.
  - `what a create refuses`:
    - Event names outside the catalogue give a 422 `VALIDATION_ERROR` naming the offending names, with `details.field` set to `eventTypes`.
    - A URL the guard refuses gives a 422 with a generic message that does not leak the address. Nothing is stored, and the logger's `warn` is called with the reason.
    - Hitting the tenant cap (`NODE_WEBHOOK_SUBSCRIPTION_CAP`) gives a 409 `WEBHOOK_SUBSCRIPTION_LIMIT_REACHED`, and the URL is not checked in that case.
  - The remaining tests (update, secret ring, removal) are described in the module header but are not visible in the provided excerpt.

## Relationships
- **`services/subscriptions`**: the unit under test. It provides `create`, `update`, `list`, `getById`, `enable`, `disable`, `remove`, `createSecret` and `removeSecret`.
- **`services/catalog`**: `registerWebhookCatalog` sets which event names are valid.
- **`repository`**: `webhookSubscriptionRepository` and `webhookDeliveryRepository`. Tests use them to seed foreign-tenant rows, force an auto-disable via `.disable()`, and read stored state.
- **`model`**: supplies the `WebhookSubscriptionDocument` type for `read`.
- **`secrets`**: `mintRingSecret().entry` builds secret entries for seeded rows.
- **`audit` (webhooks)**: `webhooksAuditActions` names the actions that are asserted on.
- **`infrastructure/observability/audit`**: mocked so emitted events can be inspected.
- **`infrastructure/adapters/logger`**: the `logger` is stubbed and asserted on.
- **`types/index`**: `WebhookEventFilter`.
- **`tests/support/*`**: `setup-test-db` (DB lifecycle), `callers` (`callerAs`), `environment` (`setEnvironment`, used to set the subscription cap).

## Notes
- Mock variable names must start with `mock` so the hoisted `jest.mock` factories can reference them.
- The audit module must be replaced rather than spied on (see the in-file comment).
- Tests that need a clean checked-URL list reset `mockChecked.length = 0` mid-test, for example after setup in the cap test.
