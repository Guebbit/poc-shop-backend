---
source: scripts/contracts/asyncapi-webhook-events.ts
source_sha256: 8952505a93c26c4e40671fde277b779e9f70455d2e29c5d84a2fe2b9c5b5baa1
context_sha256: 5da51d846306f3eba76f761ee08b3c31e41b487260ebfe91ae88e0872c2237e3
generated_at: 2026-12-14T10:14:14.023305+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/asyncapi-webhook-events.ts

## Purpose
Each module that fires a public webhook owns an `asyncapi.webhooks.yaml` fragment. This file is the thin layer that finds those fragments and lists the event names they declare. The bundler merges the fragments into the AsyncAPI `webhooks` section only, so a deployment without `webhooks` carries none of them, and a deployment without `orders` carries no `order.*` channel. The principle is that a module's contract leaves with the module, as on the OpenAPI side.

## Key elements
- `webhookEventFragments()`: returns the absolute paths of every module's webhook-event fragment, sorted alphabetically. It delegates to `sectionFragments('webhooks')`.
- `webhookEventNames()`: reads each fragment with `readFileSync` and parses it with `yaml`'s `parse`. It returns the keys of each fragment's `channels` object, in fragment order and then channel order, with a missing `channels` treated as empty. It is the list of event names any module ships.
- `WEBHOOKS_SECTION` (private constant): the `'webhooks'` section name, which is the `webhooks` module's own section.

## Relationships
- `scripts/contracts/asyncapi-section-fragments.ts`: supplies `sectionFragments`, the generic discovery and merge logic. This file only specializes it to the `webhooks` section.
- `scripts/contracts/openapi-bundle.ts`: per the doc comment, the REST contract fills its subscription `eventTypes` enum from `webhookEventNames()` instead of copying the list. This is inferred from the comment, because the file does not import the bundle.
- `tests/unit/scripts/contracts/asyncapi-webhook-events.test.ts`: the unit test for these exports.
- `tests/unit/scripts/mutation/ci/waves.test.ts`: a related test in the dependency graph. Nothing in this file shows how the two are connected.

## Notes
- `webhookEventNames()` does not deduplicate. Its doc says "each event name once", which holds only if no two fragments declare the same channel key.
- The parse is plain YAML and assumes no custom tags in a fragment.
- Background is in `scripts/contracts/fragments.ts`, via the module doc's `@see` reference to the contract-fragmentation notes (section "module-owned-webhook-events").
