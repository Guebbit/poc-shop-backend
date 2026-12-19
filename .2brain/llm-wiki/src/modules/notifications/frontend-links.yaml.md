---
source: src/modules/notifications/frontend-links.yaml
source_sha256: 5ac08667c48316a3bd071491e7bb5f46f104b6b810f12b62d4b3887c917e56ee
context_sha256: 22aa8c7522a7602921a7582e58efac64d0f3b3e8dd2f48727a8d474c604cd6c4
generated_at: 2026-12-19T11:37:37.389991+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/frontend-links.yaml

## Purpose
Holds frontend link templates for the notifications module. It currently maps a staff-facing page to a URL path pattern, so other code can build links to that page.

## Key elements
- `staffPages` — top-level map of staff-facing page links.
  - `webhookSubscription` — the path template `webhooks/subscriptions/{id}`. `{id}` is a placeholder for a webhook subscription identifier.

## Relationships
- Sits next to `src/modules/notifications/openapi.yaml` in the notifications module. The `{id}` placeholder and the "webhook subscription" naming suggest a link to the webhook subscriptions the API describes. The file itself doesn't reference the OpenAPI spec.

## Notes
- The path is relative: it has no leading slash and no host.
- The file doesn't say how `{id}` is substituted or which code reads it.
