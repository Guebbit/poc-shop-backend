---
source: src/modules/webhooks/controllers/update-subscription.ts
source_sha256: 381f9138269149ac3dcd871d232f51be8b3c085b0e84db0162dc741b7aba42cd
context_sha256: bdf59b3c75df64af85cd566487d5103c9b59251799e6a7cf4e816b4edb8a938e
generated_at: 2026-12-14T14:52:16.262406+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/controllers/update-subscription.ts

## Purpose
Defines the HTTP controllers for `PUT /webhooks/subscriptions/:id` (full replace) and `PATCH /webhooks/subscriptions/:id` (partial merge). Both are produced by the shared `createUpdateController` factory. The controllers deliberately do not change the secret ring or the enabled state. Those have their own action routes (rotate, remove a secret, enable, disable) with separate controllers.

## Key elements
- `replaceWebhookSubscription`: the `PUT` handler, validated with `ReplaceWebhookSubscriptionBody`.
- `updateWebhookSubscription`: the `PATCH` handler, validated with `UpdateWebhookSubscriptionBody`.
- Both come from a single `createUpdateController({...})` call, configured with:
  - `versioned: true`
  - `entity: 'webhookSubscription'`
  - `notFoundKey: 'generic.error-item-gone'`
  - `update`: calls `webhooksService.updateSubscription(id, changes, tenantCallerContextOf(request))`.
  - `present`: formats the result with `viewSubscription(subscription, tenantCallerContextOf(request).caller)`.

## Relationships
- `src/infrastructure/surfaces/create-update-controller.ts`: supplies the factory that builds both handlers. This file only provides the schemas, the update callback, and the presenter.
- `src/infrastructure/http/request.ts`: provides `tenantCallerContextOf`, which derives the tenant-scoped caller context from the request for both the update call and the presenter.
- `src/modules/webhooks/services/index.ts`: exports `webhooksService`, whose `updateSubscription` performs the update.
- `src/modules/webhooks/services/actions.ts`: exports `viewSubscription`, which renders the subscription for the response.
- `src/modules/webhooks/routes.ts`: the route wiring that exposes these two exports.

## Notes
- Both verbs share one service method, `updateSubscription`. The factory decides which schema applies to each verb.
- Everything is tenant-scoped, since the caller context is derived from the request in both `update` and `present`.
- Schemas are imported from `@api/schemas.zod`.
