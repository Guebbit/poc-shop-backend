---
source: tests/cross-cutting/contract-bundles.test.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:37:23.569602+00:00
=======
generated_at: 2026-12-19T06:29:02.113263+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/contract-bundles.test.ts

## Purpose
<<<<<<< HEAD
A Jest suite that checks the repository's contract documents (the OpenAPI bundle, the two AsyncAPI bundles and the generated API client collections) against the sources they are built from. It separates two kinds of bundle. COMPILED bundles are built from authored fragments and are `.gitignore`d. They are rebuilt by `postinstall`, and `npm run check` is what verifies they match a fresh build. GENERATED bundles, the client collections, are built whole from `openapi.yaml` and the demo dataset, so the tests assert the generator's behaviour. The header also says compiled bundles carry no comments, because they are parsed and a parse drops comments. That is a placement convention and is not tested.

## Key elements
- `counted(groups)`: sums the requests in a collection's folders, whether the tool nests them under `items` or `children`.
- `bundleByName(name)`: looks up a `ContractBundle` in `CONTRACT_BUNDLES` and throws if none matches.
- `describe('every contract bundle')`: for each non-generated bundle, checks that its output path (relative to `REPO_ROOT`) is in the `SHARED_FILES` backend list exactly when `bundle.shared !== false`. This exempts generated collections and the private `asyncapi` bundle, because the frontend holds the public AsyncAPI bundle instead.
- `describe('MODULE_SECTIONS')`: checks that the set equals the enabled modules from `enabledModules` that have `src/modules/<name>/openapi.yaml` on disk. This is a second, independent computation, because `openapi-bundle.ts` cannot import `enabledModules` itself.
- `Operation` interface: the minimal shape of a path-item member (`requestBody`, `responses`) that the tests read.
- `describe('the OpenAPI bundle')`:
  - Each module document must have `openapi` and `paths` defined. It must have non-empty `components.schemas` when it has no operations or any operation has a request or response body.
  - Every path in the committed bundle belongs to exactly one module or to the root. The root paths must be exactly `/`, `/config`, `/livez`, `/readyz` and the security.txt well-known route.
- `asyncDocument(name)`: parses a committed AsyncAPI bundle into a typed shape.
- `describe.each(['asyncapi', 'asyncapi-public'])`: each bundle must have at least one channel. Every channel must declare at least one message, and each must exist in `components.messages`. Every operation must resolve to an existing channel and to one of that channel's own messages (the visible text ends mid-check).

## Relationships
- `scripts/contracts/bundle-registry.ts`: supplies `CONTRACT_BUNDLES`, `isGenerated`, `readCommittedBundle`, `assembleBundle` and the `ContractBundle` type. These drive most of the cases.
- `scripts/contracts/openapi-bundle.ts`: supplies `MODULE_SECTIONS` and `moduleSpec(section)`, used to locate and read each module's OpenAPI document.
- `scripts/contracts/client-collections-bundle.ts`: supplies `allProbes`, which is imported for the generated-collection checks.
- `scripts/pairing/spec-identity.ts`: supplies `SHARED_FILES`, the cross-repo guard list that the shared-file test compares against.
- `src/modules.ts`: supplies `enabledModules` for the `MODULE_SECTIONS` cross-check.
- `scripts/modules-on-disk.ts`: supplies `REPO_ROOT` for path resolution.
- `tests/support/paths.ts`: supplies `isDeployed` through the `@tests/paths` alias.
- `scripts/contracts/bundle-kinds.ts`: a graph neighbour, but the visible part of the file has no direct interaction with it.

## Notes
- The shared-file test derives its exemptions from `isGenerated` and `bundle.shared` instead of a hard-coded name list. A list would go stale when a bundle is added.
- The private `asyncapi` bundle must be absent from `SHARED_FILES`, not merely allowed to be. Listing it would force the frontend to carry the queue channels, which the public/private split removed.
- Several imports (`assembleBundle`, `allProbes`, `isDeployed`, `counted`) are not used in the visible portion. They are presumably used by tests further down the file.
- The file also imports the generated realtime types from `src/types/asyncapi.generated`. The visible text says those types are an output of the AsyncAPI documents.
- The shared-file test's comments refer to a "byte-for-byte case above", but that case is not in the visible portion.
=======
Jest cross-cutting suite that checks the repo's contract documents (OpenAPI, AsyncAPI, API client collections) are structurally sound and consistent with the modules, registry and cross-repo sharing list. It separates two kinds of bundle. COMPILED bundles are built from authored fragments and are `.gitignore`d. Rebuilding them and comparing to a fresh build is left to `npm run check:contracts`, so this file doesn't repeat that check. GENERATED bundles (Bruno client collections) are checked by running the generator in memory, since a generator that stops covering the contract is the real failure.

## Key elements
- `counted(groups)`: counts requests across a collection's folders, whether the tool nests them under `items` or `children`.
- `bundleByName(name)`: looks a bundle up in `CONTRACT_BUNDLES` and throws if it is missing.
- `Operation` interface: the slice of an OpenAPI path-item member the tests read (`requestBody`, `responses[*].content`).
- `asyncDocument(name)`: parses the committed AsyncAPI bundle into a typed shape (servers, channels, operations, components).
- `describe('every contract bundle')`: each non-generated bundle's output path is in the cross-repo `SHARED_FILES` backend list exactly when `bundle.shared !== false`.
- `describe('MODULE_SECTIONS')`: the set equals the enabled modules that have `src/modules/<name>/openapi.yaml` on disk.
- `describe('the OpenAPI bundle')`:
  - Every module document has `openapi` and `paths`. It also has `components.schemas` whenever it has no operations or any operation declares a body.
  - Every documented path in the committed bundle belongs to exactly one module or to the root. The root paths must be exactly `/`, `/config`, `/livez`, `/readyz` and one further root path under `/.well-known/`.
- `describe.each(['asyncapi', 'asyncapi-public'])`: each channel declares at least one message, and every message resolves in `components.messages`. Every operation points at an existing channel and at that channel's own messages (the `$ref` must start with `#/channels/<channel>/messages/`).

The file continues past this point. The remaining cases, including the generated-types and client-collection checks, are not covered here.

## Relationships
- `scripts/contracts/bundle-registry.ts`: supplies `CONTRACT_BUNDLES`, `isGenerated`, `readCommittedBundle`, `assembleBundle` and the `ContractBundle` type. This is the main driver of the tests.
- `scripts/contracts/openapi-bundle.ts`: supplies `MODULE_SECTIONS` and `moduleSpec(section)`, which gives each module document's path.
- `scripts/contracts/client-collections-bundle.ts`: supplies `allProbes`, used for the generated client collections.
- `scripts/pairing/spec-identity.ts`: supplies `SHARED_FILES`, the cross-repo guard list that the shared-bundle test compares against.
- `src/modules.ts`: supplies `enabledModules`, the independent source for the `MODULE_SECTIONS` check.
- `scripts/modules-on-disk.ts`: supplies `REPO_ROOT`, used to build and relativize paths.
- `scripts/contracts/bundle-kinds.ts`: a graph neighbor, but nothing in the visible part of the file uses it directly.

## Notes
- The shared-bundle test reads `generated` and `shared` from the registry instead of listing names, so a new bundle can't silently escape the check.
- The full `asyncapi` bundle must stay out of `SHARED_FILES`. The frontend holds a separate public AsyncAPI document instead, and listing the full one would force the queue channels back onto the frontend.
- `MODULE_SECTIONS` is checked against `enabledModules` here rather than in `openapi-bundle.ts`. Importing module code there would pull in the generated `@api/` client that the bundler itself produces.
- Compiled bundles are parsed, so none keeps comments. The header says that is a placement convention and is not asserted.
>>>>>>> core
