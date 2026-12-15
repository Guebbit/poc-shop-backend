---
source: src/modules/webhooks/controllers/get-subscription.ts
source_sha256: 1807f8c3ce42a66b679e7d6e44a705ffb0b1c42a904c4cad86200a782e405665
context_sha256: f9b4f5eff73b0f9924794a121c019165c7f7f4460dc9ee95bb80625ce2c3a942
generated_at: 2026-12-14T14:51:17.325471+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/controllers/get-subscription.ts

## Purpose
Controller for `GET /webhooks/subscriptions/:id`. It returns a single webhook subscription belonging to the caller's tenant, including the caller's `actions`. A missing subscription and one owned by another tenant both produce a 404.

## Key elements
- `getWebhookSubscription`: the exported controller, built with `createItemController`. Its configuration is:
  - `entity: 'webhookSubscription'`
  - `notFoundKey: 'generic.error-item-gone'`, the message key used for the 404 response
  - `fetch(id, request)`, which calls `webhooksService.getSubscription(id, tenantCallerContextOf(request))`

## Relationships
- `src/infrastructure/surfaces/create-item-controller.ts`: provides `createItemController`, which builds the controller from the config above. The file itself contains no request or response handling.
- `src/infrastructure/http/request.ts`: provides `tenantCallerContextOf`, which turns the request into the tenant caller context passed to the service.
- `src/modules/webhooks/services/index.ts`: provides `webhooksService`, whose `getSubscription` does the lookup.
- `src/modules/webhooks/routes.ts`: this is where the controller is expected to be wired to the `GET /webhooks/subscriptions/:id` route. That wiring isn't visible in this file.

## Notes
- Tenant scoping is passed to the service through the caller context. The controller adds no separate tenant check.
- The 404 for a miss and for another tenant's id is described in the doc comment. Whether it comes from the service or from `createItemController` isn't visible here.
