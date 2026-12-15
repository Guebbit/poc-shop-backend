---
source: src/modules/webhooks/services/deliveries.ts
source_sha256: 7ca7d173cc95ec37dba5493133ba56cb2b5a433da6c6e32116ec53733d15ee76
context_sha256: 4364878e9c41906246ab00b2e5b49d2e2e6bc1dc11fec4f1a2963c98ab66009b
generated_at: 2026-12-14T14:56:46.212973+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/services/deliveries.ts

## Purpose
Service layer for the webhook delivery log. It exposes paged listing, single-delivery lookup, and synchronous replay of a delivery against its subscription's current URL and secret ring. All reads are scoped to the caller's tenant.

## Key elements
- `DeliveryListFilters` — the accepted query shape for `GET /webhooks/deliveries`: `subscriptionId`, `status`, `page`, `pageSize`.
- `list(context, filters)` — searches `webhookDeliveryRepository` within the caller's tenant using `WEBHOOK_DELIVERY_SORT` (newest first). It remaps `subscriptionId` to the repository's `subscription` filter key. For each page it then does two extra reads:
  - `findEnabledIdsAmong` finds which of the page's subscriptions are enabled.
  - `subjectIdsOf` finds the subject id of rows whose event type the caller may read.

  Each returned row gets an optional `subjectId` and an `actions` object from `deliveryActions`.
- `get(id, context)` — fetches one delivery in the tenant and returns it through `presentWebhookDelivery`, with the same `actions` and a read-permission flag. It returns a 404 for an unknown id or another tenant's delivery.
- `replay(id, context)` — re-sends one delivery synchronously. In order, it:
  1. Looks up the delivery in the tenant (404 if missing).
  2. Checks event readability with `unreadableEventTypes` and refuses with `rejectEventReadRequired` (403 `WEBHOOK_EVENT_READ_REQUIRED`).
  3. Loads the subscription (404 if gone) and refuses with 409 `WEBHOOK_SUBSCRIPTION_DISABLED` if it is disabled.
  4. Claims the row with `claimForReplay` (409 `WEBHOOK_DELIVERY_IN_PROGRESS` if the lease is held).
  5. Calls `attemptDelivery`, which also yields 409 if it returns nothing.
  6. Records the `ADMIN_WEBHOOK_DELIVERY_REPLAYED` audit event.
  7. Re-reads the subscription's enabled state and returns the presented delivery.
- `rejectInProgress()` — private helper that builds the shared 409 response.
- `subscriptionIdOf(row)` — private helper that converts the row's `subscriptionId` to a string. Lean rows hold an ObjectId even though the wire type says string.

## Relationships
- `../repository` — provides `webhookDeliveryRepository` (`search`, `findByIdInTenant`, `subjectIdsOf`, `claimForReplay`), `webhookSubscriptionRepository` (`findById`, `findEnabledIdsAmong`) and `WEBHOOK_DELIVERY_SORT`.
- `./attempt` — `attemptDelivery` performs the actual signed POST and attempt bookkeeping. This file adds no bookkeeping of its own.
- `./actions` — `deliveryActions` and `standingOn` compute per-row `actions` and the caller's read standing.
- `./catalog` and `./read-refusal` — `unreadableEventTypes` and `rejectEventReadRequired` enforce the event-read check on replay.
- `../presenters` — `presentWebhookDelivery` shapes single-delivery responses.
- `../audit` and `@infrastructure/observability/audit` — `webhooksAuditActions` and `recordAudit` record the replay.
- `@infrastructure/http/response` — `generateSuccess`, `generateReject` and the response types.
- `@infrastructure/i18n` — `t` supplies the error messages.
- `@infrastructure/persistence/create-repository` — supplies the `PaginatedResult` type.
- `@api/error-codes` — supplies `ERROR_CODES`.
- Re-exported through `./index` (the services barrel). Exercised by `src/modules/webhooks/tests/integration/delivery-log.test.ts`.

## Notes
- The subscription lookup and disabled check run before the claim on purpose. A claim followed by a 404 would leave the row `in_flight` under a 60s lease until the sweep reclaims it as `exhausted`.
- Replay uses the subscription's current URL and secret ring, not the ones from the original attempt. The row is updated in place.
- Replay does not bump `attempt` itself. `attemptDelivery` counts the one real HTTP attempt, and a caller-side bump would double-count it.
- The enabled state is re-read after a replay because a failed, exhausted replay can trip the auto-disable guard, which changes `actions.replay`.
- Replay requires event-read permission so that a narrowed-then-redirected stream cannot leak a payload.
- `list` returns a bare `PaginatedResult`, while `get` and `replay` return `ResponseSuccess` or `ResponseReject`.
