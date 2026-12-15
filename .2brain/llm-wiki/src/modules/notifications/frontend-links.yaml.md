---
source: src/modules/notifications/frontend-links.yaml
source_sha256: 5ac08667c48316a3bd071491e7bb5f46f104b6b810f12b62d4b3887c917e56ee
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T13:07:47.413387+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/frontend-links.yaml

## Purpose
A small YAML configuration file that maps frontend page identifiers to URL path templates for the notifications module. It currently defines links to staff-facing pages.

## Key elements
- `staffPages`: top-level map of named staff page links.
  - `webhookSubscription`: path template `webhooks/subscriptions/{id}`. The `{id}` placeholder stands for a webhook subscription identifier.

## Relationships
No graph neighbors. Nothing in the dependency graph is linked to this file, so any consumer is not visible from here.

## Notes
- The path has no leading slash and no host or base URL. Whatever reads it presumably prepends those.
- The `{id}` placeholder must be substituted by the consumer.
