---
source: shared/contracts/spectral.asyncapi.modules.yaml
source_sha256: d90302af6f473e85d71b2671c1605f410b8a2d586e0fa5e564b7428aef04a48b
context_sha256: f93f5535c36f5c4bc5f4fce00c9319f8356381d762f7a8281183d555d18fe29a
generated_at: 2026-12-15T06:02:15.389168+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/contracts/spectral.asyncapi.modules.yaml

## Purpose
A Spectral ruleset (run by `npm run lint:asyncapi:modules`) for linting individual sections of the AsyncAPI contract on their own: each `src/modules/<name>/asyncapi.yaml` and `shared/contracts/asyncapi.workers.yaml`. Each section is a complete AsyncAPI document but not a complete API, so this ruleset turns off only the rules that ask a section to restate service-wide facts. It is the async counterpart of `spectral.modules.yaml`.

## Key elements
- **`extends: [[spectral:asyncapi, recommended]]`**: uses Spectral's built-in AsyncAPI ruleset, not the `@asyncapi/parser` ruleset. A section missing `id` or `defaultContentType` would otherwise fail with an ERROR that can't be waived per section.
- **`asyncapi-3-tags: off`**: the tag list is service-wide and is declared once in the root.
- **`asyncapi-info-contact: off` and `asyncapi-info-license: off`**: a section's `info` block only exists to make the file valid. The real contact and licence belong to the deployment.
- **Override for `../../src/modules/webhooks/asyncapi.yaml`**: turns off `asyncapi-unused-components-schema`. The webhooks section declares the shared `WebhookHeaders`, but the events that use them live in the modules' `asyncapi.webhooks.yaml` fragments, which the bundler merges in.
- **Override for `asyncapi.domain-events.yaml`**: turns off `asyncapi-servers`. Domain events bind to no server on purpose, because they go through the outbox or are emitted in-process, not sent on a broker.

## Relationships
- `asyncapi.root.yaml`: holds the service-wide facts (tags, id, `info` prose) that this ruleset stops sections from restating.
- `asyncapi.workers.yaml`: linted on its own with this ruleset. It declares its own server (`rabbitmqLocal`) beside the queues.
- `asyncapi.domain-events.yaml`: matched by the override that disables `asyncapi-servers` for it.

## Notes
- Server rules stay ON deliberately. Each section declares the server its channels bind to (e.g. `sseLocal` in the observability module), so `asyncapi-servers` and `asyncapi-channel-servers` can be checked per section. This also lets the public bundle drop the broker by dropping the section, with no second list of servers to keep in step.
- `id` and `defaultContentType` are not named here because `spectral:asyncapi` has no rule for them. Those warnings come from `@asyncapi/parser`'s ruleset, which `npm run lint:asyncapi` runs against the assembled bundles, where they are real defects.
- The webhooks override is relative to this file's location (`../../src/modules/...`). The merged webhooks section is linted whole as part of `asyncapi.yaml`.
