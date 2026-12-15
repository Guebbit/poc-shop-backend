---
source: tests/cross-cutting/raw-body-paths.test.ts
source_sha256: 9e1d11d4f900d264589357589a3d4fa576e1f73553dc81b46876351bf7b147b9
context_sha256: 06125a4651685310df25c9590c42a480dda4e4f932a3806610942689886f3989
generated_at: 2026-12-14T15:28:32.685934+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/raw-body-paths.test.ts

## Purpose
A cross-cutting Jest test that checks every enabled module's `rawBodyPaths` resolves to a route actually mounted on that module's own router. The app's security setup builds the JSON parser's raw-body allowlist by concatenating these paths with the first mount's `basePath`. A typo silently disables signature verification: the path never matches, the JSON body parser re-encodes the body, and downstream signature checks fail against altered bytes. The test turns that silent failure into a visible one.

## Key elements
- **`describe('rawBodyPaths')`** with two tests:
  - **Canary test** – asserts the sweep isn't vacuous. If the `payments` module is deployed (`isDeployed('payments')`), at least one module must declare a raw-body path. Otherwise it only requires that `enabledModules` is non-empty.
  - **Resolution test** – for each module with `rawBodyPaths`, builds a set of route paths from the module's first mount (`mounts[0].routes`) and reports any declared path that no route covers. It expects the resulting `dangling` list to be empty.
- **`covers(path)`** – a declared path matches a mounted route if it equals the route or is a segment-boundary prefix of it (`/webhook` covers `/webhook/:provider`).
- Failure messages have the form `<module name>: rawBodyPaths declares "<path>", which no route on its own router mounts`.

## Relationships
- **`src/modules.ts`** – supplies `enabledModules`. The test reads each module's `name`, `rawBodyPaths` and `mounts`.
- **`tests/support/paths.ts`** (imported as `@tests/paths`) – supplies `isDeployed`, which decides how strict the canary is.
- **`tests/support/routes.ts`** (imported as `@tests/routes`) – supplies `routeSignatures`, which turns a mount's routes into signature strings. The test takes the second space-separated token of each as the route path.

## Notes
- Only the first mount (`mounts[0]`) is checked. This mirrors how the allowlist composition uses only the first mount's `basePath`.
- A module with no `rawBodyPaths` is skipped.
- Route paths are parsed with `signature.split(' ', 2)[1]`, so this assumes `routeSignatures` returns strings shaped like `"<METHOD> <path>"`.
