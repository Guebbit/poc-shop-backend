---
source: src/modules/webhooks/authorization.yaml
source_sha256: ab2e0ffc542d760c23e71740b7cca1b429c9bbb7c18b6ed68015049a7db708c8
context_sha256: e5b9d38119c7e71ff918b00162df10cb01209edd6bb97a2298a0f9bfa597a355
generated_at: 2026-12-14T14:50:23.495573+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/authorization.yaml

## Purpose
Declares the authorization rules (permission keys) and rule sets for the `webhooks` module. It defines which actions can be performed on `WebhookSubscription` within a tenant, and groups them into display and management sets that can be assigned to roles.

## Key elements
- **`rules`**: four tenant-scoped rules on subject `WebhookSubscription`, module `webhooks`:
  - `read`: view subscriptions, the delivery log and the event catalogue.
  - `create`: add a subscription, minting its first secret.
  - `update`: change a subscription, enable or disable it, rotate or drop a secret from its ring, and replay a delivery. These share one key because they have the same blast radius (the wrong party gets signed deliveries, or the right one stops getting them).
  - `delete`: remove a subscription. Kept separate from `update` because its blast radius differs.
- **`sets`**: named bundles of rules, each in module `webhooks`:
  - `WebhookDisplay`: `read:WebhookSubscription`.
  - `WebhookManagement`: `create:`, `update:` and `delete:WebhookSubscription`.

## Relationships
- `authorization-roles.yaml` is the sibling file in the same module. It is the likely place where roles reference these rules or sets. That file's contents are not shown here.
- `openapi.yaml` is the module's API spec. It is related through the dependency graph, but nothing in this file references it directly.

## Notes
- Rule identifiers take the form `action:Subject`, for example `read:WebhookSubscription`. Sets refer to rules in that form.
- `WebhookManagement` does not include `read`. Anyone who needs to view subscriptions as well as manage them needs `WebhookDisplay` too.
- Delivery log, event catalogue, secret rotation and replay have no rules of their own. They fall under `read` and `update`.
