---
source: tests/support/cached-routes.ts
source_sha256: 2e308feff42fd0f06e468e6e66027458aaaabeaa1fc8dd7de9f87b6e57ae65ec
context_sha256: a8e39c0fb0622875b35cab278f0619a3a421ef01d528a3ac9cf0dee428367540
generated_at: 2026-12-14T15:57:58.264419+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/cached-routes.ts

## Purpose
Test helper that reads a module's real Express routers back and lists the GET routes that declare a cache policy through `privateNoCache`, `publicNoCache` or `setCache`, expressed as OpenAPI paths. It needs the app's modules loaded, so it is meant for tests only and is not for the contract bundler (which would have to boot the app before the files that app imports exist).

## Key elements
- `cachedReadPolicies(mounts)`: returns sorted `[OpenAPI path, x-cache value]` pairs for every GET route whose handler stack contains a cache middleware. Values are `private-no-cache` for `privateNoCache`, `revalidate` for `publicNoCache`, or the closure's own `cachePolicy` for `setCache`.
- `languageNeutralReads(mounts)`: returns the sorted OpenAPI paths of GET routes whose `setCache` closure has `languageNeutral === true`. This is the set a module's own `languageNeutralReads` (collected for `attachLocale`) must list.
- `policyOf(handle)` (internal): maps a handler to its `x-cache` spelling. It matches `privateNoCache` and `publicNoCache` by identity.
- `isSetCache(handle)` (internal): detects the `setCache` closure by the function name `setCacheMiddleware`.
- `toOpenApiPath(basePath, routePath)` (internal): joins the paths, converts `:id` to `{id}` and strips a trailing slash (unless the path is just `/`).
- `Layer` (internal interface): the slice of an Express router layer the walk reads (`route.path`, `route.methods`, `route.stack[].handle`). Middleware layers with no `route` are skipped.

## Relationships
- `@kernel/registry` (`src/kernel/registry.ts`): supplies the `RouteMount` type. Both exports take a module's `mounts`, each with a `basePath` and a `routes` router.
- `@infrastructure/http/middlewares/cache` (`src/infrastructure/http/middlewares/cache.ts`): provides `privateNoCache` and `publicNoCache`, which are compared by identity. It also provides `setCache`, whose returned closure is named `setCacheMiddleware` and carries `cachePolicy` and `languageNeutral`.
- `tests/cross-cutting/cache-policy-declared.test.ts` and `tests/integration/language-neutral-routes.test.ts` are the neighbors in the graph. Judging by the exports, they are the likely consumers of `cachedReadPolicies` and `languageNeutralReads` respectively, but the file itself does not show this.

## Notes
- It relies on undocumented Express router internals (`router.stack`, `layer.route`). The source comment says these are pinned by `router-internals.test.ts`.
- `setCache` detection depends on the closure's function name, so renaming `setCacheMiddleware` in `cache.ts` silently breaks detection.
- Only routes with `methods.get === true` are reported.
- For `cachedReadPolicies`, the first handler in a route's stack that yields a policy wins.
