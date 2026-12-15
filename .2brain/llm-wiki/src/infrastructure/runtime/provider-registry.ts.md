---
source: src/infrastructure/runtime/provider-registry.ts
generated_at: 2026-12-15T06:06:26.941638+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/runtime/provider-registry.ts

## Purpose
Provides a small, generic "name in, implementation out" registry that backs the interchangeable-implementation seams of this build (antibot, analytics, OAuth, and similar). It only stores and looks up. Whether an unknown name throws or resolves to `undefined` is left to each caller.

## Key elements
- **`ProviderRegistry<T>`** is the interface every registry exposes:
  - `register(name, provider)` adds an implementation, or overrides one in a test.
  - `names()` lists registered names in insertion order.
  - `resolve(name)` returns the implementation, or `undefined` if the name is unknown.
- **`registryOver`** (private) wraps a `Map<string, T>` as a `ProviderRegistry`. Both factories use it.
- **`createProviderRegistry(initial?)`** builds a private registry seeded from a record. `T` is unconstrained, so it can be a plain implementation or a lazy factory (for example `() => OAuthProvider | undefined`). The registry never invokes `T`.
- **`createSharedProviderRegistry(name, initial?)`** builds a registry whose backing map lives on `globalThis`. The key is `Symbol.for("boilerplate-node-backend.provider-registry.<name>")`. Every copy of the module in the process therefore shares the same entries for a given `name`. `initial` is applied only by the call that first creates the map.
- **`requireProvider(registry, variable, name, developmentNames?)`** is the strict resolution policy. It returns the provider, or throws an `Error` for an unknown name:
  - If `name` is in `developmentNames`, the message says it is a development double loaded only when `NODE_ENV=development`.
  - Otherwise the message is `Unknown <variable>: "<name>". Allowed: <names>.`

## Relationships
The neighbor files are the registry's consumers and its test. The file itself has no imports.
- The antibot, analytics, OAuth, invoicing and payments provider modules, plus the mail-transports and pinned-https adapters, are neighbors in the dependency graph. The source mentions only antibot, analytics, OAuth, and "doubles (a fake provider, a mail log)". It does not say which neighbor uses which function.
- Antibot and analytics are named as the cases where an unknown name must throw, so they use `requireProvider`. The app tier probes the selector at boot so a typo fails there.
- OAuth is named as the case where "not configured" is routine, so it uses plain `resolve()`.
- `tests/unit/infrastructure/runtime/provider-registry.test.ts` covers this module.

## Notes
- Use the shared variant for registries that receive doubles before the app loads, either from development doubles or from jest `setupFiles`. `jest.resetModules` and `isolateModules` re-evaluate the module, so a private map would come back empty. The doc comment says the `globalThis` approach mirrors the config store's state (`config/store.ts`).
- Registering the same name again silently replaces the earlier entry (`Map.set`).
- The unknown-name policy is deliberately not in the registry. A silent fallback on a typo could downgrade a security control.
