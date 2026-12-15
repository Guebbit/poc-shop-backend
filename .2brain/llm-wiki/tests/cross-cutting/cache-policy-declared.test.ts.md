---
source: tests/cross-cutting/cache-policy-declared.test.ts
source_sha256: 948d061349b0afb398f8f947e187090388c497eb1a26371de5671fe941738b1f
context_sha256: 7ab19e66641ba459065a07d3966a4db9c2dcd3d73c0be8c37d03246fce005f24
generated_at: 2026-12-14T15:23:13.261216+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/cache-policy-declared.test.ts

## Purpose
A cross-cutting test that keeps each module's OpenAPI contract `x-cache` declarations and its router-mounted cache policies in agreement. The bundler adds the shared `304` response from `x-cache` alone, because it cannot boot the app. If the two drift, the contract either documents an answer the route never gives or the route returns a `304` the contract never mentions.

## Key elements
- `X_CACHE_VALUE`: regex of the allowed spellings: `private-no-cache`, `revalidate`, `max-age: <digits>`, `no-store`.
- `isMounted(policy)`: returns false for `no-store`. That value is declared only; no router middleware marks it, since the controller sets the header on a streamed file. The both-ways comparison therefore covers the other three values.
- `declaredReads(module)`: reads the module's contract fragment and returns a map of route to `x-cache` value for every `get` operation that has one.
- `contracted`: the `enabledModules` that have an `openapi.yaml` under `MODULES_ROOT`. A module without one (the `notes` template) is skipped.
- Canary test: asserts the mounted cached reads across all contracted modules number more than zero, which guards against a vacuous walk.
- Per-module `it.each` test: the sorted declared `[route, policy]` entries, excluding `no-store`, must `toEqual` `cachedReadPolicies(mounts)` for that module. Every declared value must also match `X_CACHE_VALUE`.

## Relationships
- `src/modules.ts`: supplies `enabledModules`, each with a `name` and `mounts`.
- `tests/support/cached-routes.ts`: imported as `@tests/cached-routes`. Its `cachedReadPolicies(mounts)` derives the router-side list of cached GETs and their policies from a module's mounts.
- `scripts/modules-on-disk.ts`: provides `MODULES_ROOT`, used to build each module's path when checking for a contract and reading its fragment.
- `scripts/contracts/fragments.ts`: provides `readModuleFragment`, which loads the module's contract `paths`.

## Notes
- The comparison relies on `cachedReadPolicies` returning entries in the same sorted order as `.toSorted()` on the declared side.
- The test file's own comments name `privateNoCache`/`setCache` as the router middleware being compared.
