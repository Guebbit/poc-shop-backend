---
source: src/modules/webhooks/routes.ts
source_sha256: 23680524efa01d974a3ac0023046fa444021d3b13b79644ebf15056b3ced32a8
context_sha256: 551607e027bb28cbcea4f04ef1278e7b35168665ddad4099a66403c581127832
generated_at: 2026-12-14T14:55:03.350522+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/routes.ts

## Purpose
Defines the Express router for the `/webhooks` admin surface: webhook subscriptions (CRUD, enable/disable, secret rotation), the delivery log with replay, and the event catalogue. Every route is gated by a `<action>:WebhookSubscription` permission, and there are no public routes.

## Key elements
- `router` (exported): the Express `Router`. All routes are registered on it.
- `router.use(getAuth, isAuthOrCredential)`: module-wide authentication. It accepts a user session or an `sk_...` API credential.
- Subscription routes:
  - `GET /subscriptions` lists subscriptions (`read`).
  - `POST /subscriptions` creates one (`create`).
  - `GET /subscriptions/:id` fetches one (`read`).
  - `PUT /subscriptions/:id` replaces one (`update`).
  - `PATCH /subscriptions/:id` partially updates one (`update`).
  - `DELETE /subscriptions/:id` removes one (`delete`).
- State routes:
  - `POST /subscriptions/:id/enable` re-enables a subscription, whatever disabled it (`update`).
  - `POST /subscriptions/:id/disable` pauses it manually (`update`).
- Secret routes:
  - `POST /subscriptions/:id/secrets` adds a ring secret while the old one stays active (`update`).
  - `DELETE /subscriptions/:id/secrets/:secretId` drops one ring secret, ending a rotation (`update`).
- Delivery routes:
  - `GET /deliveries` returns the delivery log, newest first (`read`).
  - `GET /deliveries/:id` returns one delivery (`read`).
  - `POST /deliveries/:id/replay` re-sends a delivery now (`update`).
- `GET /events`: the event catalogue a subscription can filter on (`read`).

## Relationships
- `@kernel/middlewares/authorizations` supplies `getAuth`, `isAuthOrCredential` and `requirePermission`. They provide the authentication and per-route permission checks.
- Each route is handled by one controller in `./controllers/`:
  - `get-subscriptions`
  - `post-subscription`
  - `update-subscription` (provides both `replaceWebhookSubscription` and `updateWebhookSubscription`)
  - `get-subscription`
  - `delete-subscription`
  - `post-subscription-enable`
  - `post-subscription-disable`
  - `post-subscription-secret`
  - `delete-subscription-secret`
  - `get-deliveries`
  - `get-delivery`
  - `post-delivery-replay`
  - `get-events`
- `module.ts` is a graph neighbor. The router is presumably mounted at `/webhooks` there, but that wiring is not visible in this file.

## Notes
- It uses `isAuthOrCredential` rather than `isAuth` on purpose. Machine consumers with an API key may manage subscriptions.
- All permissions use the single subject `WebhookSubscription`, including for deliveries and events. Reading deliveries and events needs `read`, and replaying a delivery needs `update`.
- Secret add and remove, and enable and disable, all require `update`, not `create` or `delete`.
