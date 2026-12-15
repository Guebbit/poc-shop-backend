---
source: src/modules/webhooks/services/subscriptions.ts
source_sha256: 20643b186724948510ab8fa2914cf9bd7849cb3df57bedf5c14710ab4f5d3879
context_sha256: ed144630353222bf46bd1a6461c660a7b78b23545045b8c435982a796bf0131d
generated_at: 2026-12-14T14:57:48.297751+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/services/subscriptions.ts

## Purpose
Subscription CRUD for the webhooks module: list, get, create (mints the ring's first secret), update (url, description and event filter only), `enable`/`disable`, secret-ring actions (`createSecret`/`removeSecret`), and remove. Everything is tenant-scoped: reads and writes narrow to `context.caller.tenantId`.

## Key elements
- `SubscriptionWithMintedSecrets`: result shape pairing a subscription document with plaintext secrets minted by this call. `secret` is set only by `create`, `newSecret` only by `createSecret`. Plaintext is shown once.
- `SubscriptionListFilters`: accepted query filters (`enabled`, `autoDisabled`, `sort`, `page`, `pageSize`) for `GET /webhooks/subscriptions`.
- `list(context, filters)`: searches the tenant's subscriptions via the repository and decorates each row with the caller's `actions`. `enabled` is remapped to the repository's `disabled` filter (`!enabled`), since the stored fact is `disabledAt`. Sorting goes through the repository's `sortable` whitelist, with newest-first as the default.
- `getById(id, context)`: returns the subscription view with `actions`, or `undefined` if the id is unknown or belongs to another tenant. The two cases are indistinguishable.
- `create(body, context)`: validates the request, enforces the tenant cap, runs the SSRF check, mints the first secret via `mintRingSecret()` and inserts the row. Returns `201` with `{ subscription, secret }`, or a rejection (see Notes).
- `finalizeCreate`: after insertion, ranks the row with `insertionRank`. If the rank is over the cap it calls `rollbackOverCap`. Otherwise it records the `ADMIN_WEBHOOK_SUBSCRIPTION_CREATED` audit event and returns the success envelope.
- `refuseUnsafeUrl`: runs `resolveSafeOutboundTarget` with a 5 s timeout (`URL_CHECK_TIMEOUT_MS`). Any failure, including a timeout, becomes a 422 on the `url` field.
- `refuseUnknownEvents`: 422 on the `eventTypes` field for names not in the catalogue.
- `refuseUnreadableEvents`: 403 `WEBHOOK_EVENT_READ_REQUIRED` for events the caller may not read.
- `rejectLimitReached`: 409 `WEBHOOK_SUBSCRIPTION_LIMIT_REACHED`.
- The rest of the file (update, enable/disable, secret actions, remove) is declared in the module header but not shown here.

## Relationships
- `../repository` (`webhookSubscriptionRepository`): `search`, `findByIdInTenant`, `count`, `deleteOne`, and the insert in `create`. Its document type comes from `../model`. `PaginatedResult` comes from `persistence/create-repository`.
- `../secrets`: `mintRingSecret`, `liveRingEntries` and `removeRingSecret` handle the secret ring.
- `../config`: `getWebhookSubscriptionCap()` supplies the per-tenant limit.
- `./actions`: `standingOn`, `viewSubscription` and `withSubscriptionActions` attach the caller's `actions` to returned subscriptions.
- `./catalog` and `./read-refusal`: `unknownEventTypes`, `unreadableEventTypes` and `rejectEventReadRequired` back the event-filter checks.
- `infrastructure/adapters/ssrf-guard`: `resolveSafeOutboundTarget` and `SsrfRefusedError` for URL validation on input.
- `infrastructure/adapters/logger`: logs the real refusal reason and detail for refused URLs.
- `infrastructure/http/response`: `generateSuccess`, `generateReject` and `fieldError` build the envelopes.
- `infrastructure/i18n`: `t()` supplies the localized error messages.
- `infrastructure/observability/audit` (`recordAudit`), `audit-changes` (`auditChanges`) and `../audit` (`webhooksAuditActions`): audit trail for mutations. The code shown here records only the create event.
- `infrastructure/persistence/changes` (`clearedOrValue`): imported; its use is not visible in the shown portion.
- `@api/error-codes`: `ERROR_CODES` for the cap-reached error.

## Notes
- **Cap is enforced twice.** A `count` before insert rejects the common case. `insertionRank` after insert counts the tenant's rows with `_id <= this row's _id`, and an over-cap row is deleted and answered with 409. This closes the race where concurrent creates all pass the pre-check.
- **URL refusals are deliberately opaque.** The caller sees only the `webhooks.url-refused` message. The real reason and the resolved detail go to the logger so they don't map the internal network. The same guard runs again at delivery time, because DNS can change after the input check passes.
- **Order of checks in `create`:** unknown events (422), unreadable events (403), cap (409), SSRF (422), then mint and insert.
- **`finalizeCreate` uses `async`/`await` on purpose.** TypeScript narrows a `.then` callback to one branch of the returned union, which `await` avoids.
- **Cross-tenant ids.** Lookups are scoped by tenant, so another tenant's id behaves like a missing one.
