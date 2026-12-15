---
source: tests/cross-cutting/contract-bundles.test.ts
generated_at: 2026-12-14T15:23:31.556037+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/contract-bundles.test.ts

## Purpose
Jest suite that checks the repo's contract documents (the OpenAPI bundle, the two AsyncAPI bundles, and the generated API client collections) are what they claim to be. Compiled bundles are `.gitignore`d and rebuilt by `postinstall`, so "does the file equal a fresh build" is left to `npm run check`. Generated client collections (Bruno only today) are checked by building them in memory, since the generator is the thing that can regress. The header notes that compiled bundles carry no comments because they are parsed, but that placement is not asserted.

## Key elements
- `counted(groups)`: sums the requests in a collection's folders, whether the tool nests them under `items` or `children`.
- `bundleByName(name)`: looks up a bundle in `CONTRACT_BUNDLES` and throws if none matches.
- `Operation` interface: the slice of a path-item member this file reads (`requestBody`, `responses[*].content`).
- `asyncDocument(name)`: parses a committed AsyncAPI bundle into a typed shape (servers, channels, operations, components).
- `describe('every contract bundle')`: for each non-generated bundle, asserts that being listed in `SHARED_FILES` (by backend path relative to `REPO_ROOT`) matches `bundle.shared !== false`. Generated bundles are exempt, and the full `asyncapi` bundle is exempt because the frontend holds the public AsyncAPI bundle instead. Which bundles are exempt is derived from the registry rather than hardcoded.
- `describe('MODULE_SECTIONS')`: compares `MODULE_SECTIONS` with the enabled modules that have `src/modules/<name>/openapi.yaml`. This is a second, independent computation, because `openapi-bundle.ts` cannot import `enabledModules` without pulling in code that depends on the client the bundler itself produces.
- `describe('the OpenAPI bundle')`:
  - Every module document must be standalone: it needs an `openapi` key and a `paths` key (which may be empty). It needs non-empty `components.schemas` when it has no operations or any operation has a request body or response content.
  - Every path in the committed bundle belongs to exactly one module, or to the root. The root-owned set is asserted to be exactly `/`, `/.well-known/security.txt`, `/config`, `/livez` and `/readyz` (served by the application shell rather than a module).
- `describe.each(['asyncapi', 'asyncapi-public'])`: each bundle must parse and have at least one channel. Every channel must declare messages that exist in `components.messages`. Every operation must resolve to an existing channel and to one of that channel's own messages. The file continues beyond what is shown here.

## Relationships
- `scripts/contracts/bundle-registry.ts`: provides `CONTRACT_BUNDLES`, `assembleBundle`, `isGenerated`, `readCommittedBundle` and the `ContractBundle` type.
- `scripts/contracts/openapi-bundle.ts`: provides `MODULE_SECTIONS` and `moduleSpec(section)`, which gives the path of a module's OpenAPI file.
- `scripts/contracts/client-collections-bundle.ts`: provides `allProbes`. The visible code imports it, but its use falls in the part not shown.
- `scripts/contracts/bundle-kinds.ts`: not imported in the visible portion.
- `scripts/pairing/spec-identity.ts`: provides `SHARED_FILES`, the list of files guarded against the frontend copy.
- `src/modules.ts`: provides `enabledModules`, used to cross-check `MODULE_SECTIONS`.
- `scripts/modules-on-disk.ts`: provides `REPO_ROOT`.
- `tests/support/paths.ts`: provides `isDeployed` through the `@tests/paths` alias. The visible code does not use it.

## Notes
- The tests read the committed (built) bundles through `readCommittedBundle`, not rebuilds. Freshness is deliberately left to `npm run check`.
- Parsing with `yaml` drops comments, so the bundles never carry any. Explanations live in the module files.
- The suite's comments argue against hardcoded name lists in favor of deriving from the registry, so new bundles are not silently exempted or demanded.
