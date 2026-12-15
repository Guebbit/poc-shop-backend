---
source: scripts/contracts/generate-asyncapi-types.ts
source_sha256: e5680835b9188e942f7061b75479f11cb8bb9d68d89b85fc2d8ae983bca0bbc5
context_sha256: 995abe628e3d862e96749604af50b6d3b1b1fd9a360101fc201022927f1ec68c
generated_at: 2026-12-14T10:16:57.870416+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/generate-asyncapi-types.ts

## Purpose
A `tsx` script that generates TypeScript realtime contract types from the bundled root `asyncapi.yaml`, writing them to the path given by `--out`. It exists so the types track the contract. With `--check` it writes nothing and exits 1 on a mismatch. This file is a shared script that exists as two copies that differ (backend and frontend), and fixes must be kept in step by hand. The backend copy also emits queue-payload Zod validators. The frontend copy emits an inlined JSON-Schema map for runtime SSE-frame validation instead.

## Key elements
- `INPUT` / `OUTPUT`: `INPUT` is `<REPO_ROOT>/asyncapi.yaml`. `OUTPUT` is the `--out` path, resolved with `requiredPath`.
- `AsyncApiChannel`, `AsyncApiMessage`, `AsyncApiServer`, `JsonSchema`, `AsyncApiDocument`: minimal local interfaces for the slice of AsyncAPI 3.0 that the generator reads.
- `toPascalCase`: sanitizes a source name into a `PascalCase` identifier.
- `lastRefSegment`: returns the raw final path segment of a `$ref`.
- `refToTypeName`: turns a `$ref` into a generated type name (`PascalCase` of its last segment).
- `resolveMessagePayloadType`: resolves a message name to its payload type name, or `'unknown'` if the message is undeclared or has no payload `$ref`. It uses `Object.hasOwn` rather than a nullish check, so a missing key doesn't throw a TypeError or trip `no-unnecessary-condition`.
- `collectChannelMessageEntries`: builds sorted `{channelName, messageType}` entries for the channels a caller's `select` predicate picks. The channel name is `address ?? key`, and the message type is the resolved payload type.
- `channelProtocols`: lists the protocols of the servers a channel explicitly binds to. A channel with no `servers` yields an empty list.
- `channelPayloadSchemaNames`: lists every resolved payload schema name for a channel, with `'unknown'` entries dropped.
- `renderLiteralArray`: renders a readonly literal string array export. The visible content cuts off in the middle of this function.
- Imports from `@asyncapi/modelina` (`TypeScriptGenerator`, `TS_DESCRIPTION_PRESET`, `typeScriptDefaultModelNameConstraints`, `OutputModel`): Modelina builds the TS interfaces from the spec text itself.

Per the header, the output covers payload interfaces, message aliases, per-namespace channel constants and unions, the SSE event name/payload maps, and (backend only) the domain events' name list, payload map and validators.

## Relationships
- `scripts/cli.ts`: supplies `requiredPath`, which parses the `--out` argument.
- `scripts/modules-on-disk.ts`: supplies `REPO_ROOT`, used to locate the contract file and to resolve the output path.
- `scripts/contracts/generated-file.ts`: supplies `writeOrCheck`, which handles the write-or-`--check` behavior.

## Notes
- Channels are selected by data, never by name prefix: by the `x-transport` extension (`sse`, `outbox`, `in-process`) and by the protocol of the servers they bind to. In AsyncAPI 3.0 a channel with no `servers` binds to every server, so `x-transport: sse` is the explicit marker for SSE channels.
- A domain event's channel key is `domain.<event>`, but its wire name is the channel's `address`.
- A schema the bundler copied in from the REST contract (`x-openapi-schema: <Name>`) is imported from the REST models rather than redeclared. Only that marker decides.
- Message payload types are always resolved through `resolveMessagePayloadType`, never through the message's own alias name, which may be deduped away.
- Exports a repo doesn't use are harmless, since they are tree-shaken in one repo and type-only in the other.
- Backend input is the whole contract, and frontend input is the public subset. So only the backend's output carries the queue payloads.
- Usage: `tsx scripts/contracts/generate-asyncapi-types.ts --out <path> [--check]`.
