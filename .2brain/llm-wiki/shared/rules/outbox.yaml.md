---
source: shared/rules/outbox.yaml
source_sha256: e32b414be5c2ff216ab41e9bb6e7f1ef33e7f668a4739269c261015b7bab28a3
context_sha256: 1bf594deb0973a57b5c313b0bf968abf0fc7823a44ab028a91f07e31e5645a95
generated_at: 2026-12-14T10:40:25.353059+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/outbox.yaml

## Purpose
Declares the transactional outbox's retry-policy defaults as plain data. It is not read at boot: `npm run regenerate` generates a TypeScript file under `src/kernel/` from it, and the PHP twin copies the values from it, so both implementations share one source of truth.

## Key elements
All keys sit under the top-level `outbox:` map. Units are in the key names.
- `retentionDays: 7`: days a published row is kept before the TTL index on `publishedAt` expires it.
- `maxAttempts: 10`: failed dispatches before a row is parked as `dead`.
- `leaseSeconds: 60`: how long a relay's claim on a row lasts. It must outlast one dispatch, or a slow dispatch is duplicated.
- `backoffBaseMs: 5000`: wait after the first failure. It doubles with each further failure.
- `backoffCapMs: 3600000`: upper bound on the wait (one hour), however many attempts have failed.

## Relationships
- `src/modules/account/asyncapi.domain-events.yaml` is a graph neighbor. The file content itself does not reference it, so no direct interaction is visible here.

## Notes
- `retentionDays`, `maxAttempts` and `leaseSeconds` can be overridden by `NODE_OUTBOX_*` environment variables. The backoff pair is fixed.
- Edits here take effect in the TypeScript side only after regenerating. The generated file should not be edited by hand.
- Keep `leaseSeconds` longer than the slowest expected dispatch.
