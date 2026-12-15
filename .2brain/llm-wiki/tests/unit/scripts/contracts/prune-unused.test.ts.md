---
source: tests/unit/scripts/contracts/prune-unused.test.ts
source_sha256: 2abb1dbb75cdf5bd41428b7b0a0968d27a50f698ec004bb211e1c719a6659354
context_sha256: 36579bcbaeb2f03562ffade2fce5ccfcaf746841ef0b7d4557f747dfc96ec513
generated_at: 2026-12-14T16:41:24.427240+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/prune-unused.test.ts

## Purpose
Unit tests for the `pruneUnused` step of the contracts script pipeline. They check that, given an OpenAPI bundle, components, tags, and tag groups that nothing reaches are removed while everything reachable from the paths is kept.

## Key elements
- `BUNDLE`: an inline OpenAPI 3.1 YAML fixture.
  - A used chain: `/things` GET uses the `Page` parameter, the `Thing` schema (which references `Part`), the `bearerAuth` requirement and the `Used` tag.
  - Orphans: parameter `Gone`, response `Orphan`, schemas `Lonely` (which only references `Part`) and `Unused`, security scheme `apiKeyAuth`, and tag `Orphan`.
  - `x-tagGroups` entries `Kept` (`Used`, `Orphan`) and `Emptied` (`Orphan` only).
- `pruned()`: parses `BUNDLE` with `parseOpenApi`, runs `pruneUnused` on the document, and returns `tags`, `x-tagGroups` (as `groups`) and `components` (defaulting to `{}`).
- Test cases in `describe('pruneUnused')`:
  - Keeps components reached directly or through another component: schemas `Part` and `Thing`, parameter `Page`.
  - Drops `Lonely`, which is referenced only by an unreferenced component.
  - A kind with nothing used (responses) becomes an empty `{}` map.
  - Keeps `bearerAuth`, which an operation's security requirement names, and drops `apiKeyAuth`.
  - Drops the unused `Orphan` tag, leaving `[{ name: 'Used' }]`.
  - Removes pruned tags from tag groups and drops a group left with no tags, giving `[{ name: 'Kept', tags: ['Used'] }]`.

## Relationships
- `scripts/contracts/openapi-document.ts`: supplies `parseOpenApi`, which turns the YAML fixture into the document object.
- `scripts/contracts/prune-unused.ts`: supplies `pruneUnused`, the function under test. It is called with the document and mutates it, since the tests read the same `document` afterwards.

## Notes
- The fixture has a top-level `security: []`, and the only security requirement is the operation-level one.
- Assertions read the document through a loose shape (`tags`, `x-tagGroups`, `components`) rather than full OpenAPI types.
- `pruned()` re-parses the bundle on each call, so tests don't share state.
