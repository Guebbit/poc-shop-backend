---
source: shared/contracts/asyncapi.root.yaml
generated_at: 2026-12-19T10:48:30.036801+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/contracts/asyncapi.root.yaml

## Purpose
The preamble of the service's AsyncAPI 3.0.0 contract. It holds the facts about the service itself (`id`, `info`, tags, default content type) so that domain modules don't restate them. It is the async twin of `openapi.root.yaml`. It declares no channels and no servers.

## Key elements
- `asyncapi: 3.0.0`: the spec version.
- `id: 'urn:boilerplate-node-backend:asyncapi:contracts'`: the application identifier. Both bundles carry it, because they describe one backend and one of them describes it only partly.
- `info`: title ("Boilerplate Node Backend Async Contracts"), version `0.1.0`, contact, license (AGPL-3.0) and a description saying every listed channel is implemented in the runtime.
- `info.tags`: a single `implemented` tag.
- `defaultContentType: application/json`.

## Relationships
- **`asyncapi.workers.yaml`**: sits beside this file and holds the channels for queues no domain owns. It also declares the `rabbitmqLocal` server.
- **`asyncapi.domain-events.yaml`**: another section of the contract, merged with this root by the bundler. Channels come from the sections, never from this file.
- **`spectral.asyncapi.modules.yaml` and `spectral.asyncapi.names.yaml`**: Spectral lint rulesets for the async contracts. The file doesn't say which rules apply to this root.

## Notes
- This file is not a valid standalone AsyncAPI document, because it has no `channels` until the bundler merges the sections in. Module documents are valid alone and are linted that way.
- Module fragments (`src/modules/<name>/asyncapi.yaml`) own their domain's channels. The observability module declares the `sseLocal` server.
- Servers live with the channels bound to them, not here. This lets the bundler produce a public bundle (`asyncapi.public.yaml`) without advertising a broker that API clients can't open.
- `0.1.0` is deliberately the same version as `openapi.root.yaml` and the module fragments (alpha, SemVer `0.y.z`). The breaking-change check ignores this field.
