---
source: tests/unit/scripts/contracts/asyncapi-breaking.test.ts
source_sha256: ca953a0fcc363ba49e457444db75927aa3da4685793e793e87cd3d598318becd
context_sha256: 5eff728770f70e1f286ff753033767ef67cd312deedc9c59d28b4ada5b9d573d
generated_at: 2026-12-14T16:37:55.655176+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/asyncapi-breaking.test.ts

## Purpose
Unit tests for `breakingChanges`, the AsyncAPI breaking-change detector. They check that a change to `info.version` is never reported as breaking, that removed channels are reported, and that maintainer-acknowledged breaks can be filtered out by exact path.

## Key elements
- `document(version, channels?)`: local helper that builds a minimal AsyncAPI `3.0.0` document with `info.title = 'Events'`, the given `info.version`, and `channels` (default `{ 'order.created': {} }`).
- `describe('breakingChanges')` cases:
  - Editing `info.version` (`0.1.0` → `0.2.0`) yields `[]`.
  - Moving the version "backwards" (`2.0.0` → `0.1.0`) also yields `[]`.
  - Replacing `order.created` with `order.shipped` reports a change whose `path` includes `/channels/order.created`.
  - Removing the channel while also bumping the version reports exactly `['/channels/order.created']`.
  - Passing a third argument, an acknowledged list like `[{ path, reason }]`, drops that change from the result. Only the exact JSON-pointer path is excluded: with `order.created` and `order.paid` both removed, only `/channels/order.paid` remains.

## Relationships
- Imports `breakingChanges` from `scripts/contracts/asyncapi-breaking.ts`, which is the only code under test. Its signature, as used here, is `(before, after, acknowledged?)`. It returns objects with a `path` field.
- `tests/support/erasure-sweep.ts` is a graph neighbor, but this file does not import or use it.

## Notes
- Paths are JSON-pointer style, with the channel name as a segment (`/channels/order.created`).
- Tests use the global `describe`/`it`/`expect`, with no imports from a test framework.
