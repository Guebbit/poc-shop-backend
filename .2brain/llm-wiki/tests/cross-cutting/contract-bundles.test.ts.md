---
source: tests/cross-cutting/contract-bundles.test.ts
generated_at: 2026-12-19T12:32:33.374305+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/contract-bundles.test.ts

## Purpose
Jest suite that checks the structure of the project's contract bundles (OpenAPI, the two AsyncAPI bundles, and the generated client collections). It distinguishes *compiled* bundles from *generated* ones. Compiled bundles are rebuilt by `postinstall`, so byte-equality with a fresh build is left to `npm run check:contracts` and not tested here. Generated collections (Bruno only today) are checked by running the generator in memory. The file also records that compiled bundles carry no comments, because parsing drops them. That is a placement convention and is not asserted.

## Key elements
- `counted(groups)`: counts requests across a collection's folders, whether the tool nests them under `items` or `children`.
- `bundleByName(name)`: looks up a bundle in `CONTRACT_BUNDLES` and throws if it is missing.
- `describe('every contract bundle')`: for each non-generated bundle, checks that its output path is in the `SHARED_FILES` backend set exactly when `bundle.shared !== false`. Generated bundles are exempt because the frontend holds no copy. The public AsyncAPI document the frontend holds in place of the full `asyncapi.yaml` must not be demanded of that list, so the full `asyncapi.yaml` has to be absent from the shared list. The test reads these properties and doesn't list bundle names.
- `describe('MODULE_SECTIONS')`: checks that `MODULE_SECTIONS` equals the enabled modules (from `enabledModules`) that have a `src/modules/<name>/openapi.yaml` on disk. This is an independent second computation of what `openapi-bundle.ts` derives from disk.
- `describe('the OpenAPI bundle')`:
  - Every module's standalone document has `openapi` and `paths`. It must also have schemas if it has no operations or any operation has a request or response body.
  - Every documented path in the committed bundle belongs to exactly one module, or to the root. The root paths must be exactly `/`, a `security.txt` path under `/.well-known/`, `/config`, `/livez` and `/readyz`.
- `asyncDocument(name)`: parses a committed AsyncAPI bundle into a typed shape.
- `describe.each(['asyncapi', 'asyncapi-public'])`: each bundle must parse and have at least one channel. Every channel message must resolve to a `components.messages` entry. Every operation must resolve to an existing channel and to messages bound to that channel. The visible part of the file stops mid-check.
- Imported but not used in the visible portion: `assembleBundle`, `allProbes`, `generatedTypes`, `existsSync`/`isDeployed`. Later tests, which are not shown, probably use them.

## Relationships
- `scripts/contracts/bundle-registry.ts`: supplies `CONTRACT_BUNDLES`, `isGenerated`, `readCommittedBundle`, `assembleBundle` and the `ContractBundle` type, which are the core inputs.
- `scripts/contracts/openapi-bundle.ts`: supplies `MODULE_SECTIONS` and `moduleSpec(section)`, the path to each module's OpenAPI document.
- `scripts/contracts/client-collections-bundle.ts`: supplies `allProbes`, imported for the generated client-collection checks.
- `scripts/pairing/spec-identity.ts`: supplies `SHARED_FILES`, the cross-repo guard list that the shared-bundle check compares against.
- `src/modules.ts`: supplies `enabledModules`, the independent source for the `MODULE_SECTIONS` check.
- `scripts/modules-on-disk.ts`: supplies `REPO_ROOT`, used to resolve paths.
- `tests/support/paths.ts`: supplies `isDeployed`, imported through the `@tests/paths` alias.
- `scripts/contracts/bundle-kinds.ts`: a graph neighbor. This file doesn't import it directly in the visible portion.

## Notes
- `openapi-bundle.ts` cannot check itself against `enabledModules`. Importing modules would pull in the generated `@api/` client that the bundler produces, and the bundler must run before codegen. That is why this test exists.
- A components-only module (`access`) must declare `paths: {}`, but it still needs schemas.
- Failures are written as `toEqual` on small objects, for example `{channel, message, known}`, so the failing channel or operation shows in the diff.
