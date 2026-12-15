---
source: shared/contracts/spectral.asyncapi.modules.yaml
generated_at: 2026-12-14T10:37:58.204505+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/contracts/spectral.asyncapi.modules.yaml

## Purpose
A Spectral ruleset for linting a single section of the AsyncAPI contract on its own (`npm run lint:asyncapi:modules`). Each section (`src/modules/<name>/asyncapi.yaml`, `shared/contracts/asyncapi.workers.yaml`) is a complete AsyncAPI document but not a complete API, so the rules that ask for service-wide facts are turned off here. They stay enabled for the assembled bundles via `npm run lint:asyncapi`. It is the async counterpart of `spectral.modules.yaml`.

## Key elements
- `extends: [[spectral:asyncapi, recommended]]`: uses Spectral's built-in AsyncAPI ruleset instead of the `@asyncapi/parser` ruleset. The reason is that the parser's ruleset would raise un-waivable ERRORs for a missing root `id` or `defaultContentType`.
- `asyncapi-3-tags: off`: the tag list is service-wide and declared once in the root.
- `asyncapi-info-contact: off` and `asyncapi-info-license: off`: a section's `info` block only exists to make the file a valid document.
- Override for `src/modules/webhooks/asyncapi.yaml` (written in the file as `../../src/modules/webhooks/asyncapi.yaml`): turns `asyncapi-unused-components-schema` off. This section declares the shared `WebhookHeaders`, but the events that use them are merged in from the owning modules' `asyncapi.webhooks.yaml` fragments.
- Override for `asyncapi.domain-events.yaml`: turns `asyncapi-servers` off, because domain events bind to no server (they go through the outbox or are emitted in-process).

## Relationships
- `asyncapi.root.yaml`: declares the service-wide facts (tags, id, `info` prose) that this ruleset stops sections from having to restate.
- `asyncapi.workers.yaml`: a section linted with this ruleset. It declares its own `rabbitmqLocal` server beside the queues, so the server rules still apply to it.
- `asyncapi.domain-events.yaml`: targeted by the override that disables `asyncapi-servers`.

## Notes
- Server rules (`asyncapi-servers`, `asyncapi-channel-servers`) are deliberately left ON. Each section owns the server its channels bind to, so a channel bound to an undeclared server is a real defect. This also means the public bundle can drop the broker simply by dropping the section, with no second server list to keep in step.
- `id` and `defaultContentType` are not named in the rules, because `spectral:asyncapi` has no rule for either. Warnings about them come from `@asyncapi/parser`'s ruleset, which lints the assembled bundles via `npm run lint:asyncapi`.
- Override `files` paths are written relative to the ruleset file: the webhooks path is `../../src/...` and the domain-events path is a bare filename.
