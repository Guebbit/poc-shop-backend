---
source: src/infrastructure/runtime/provider-registry.ts
source_sha256: 5f9519a4eb156f5d055765d97bbd28d2d0cba26b1a347fa3685c02e882231d80
context_sha256: de4c165219f7e9255cf206c4fe9b9c6ef3a4e097f4070a9b7f1ca262e309b971
generated_at: 2026-12-14T11:15:35.904581+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/runtime/provider-registry.ts

## Purpose
Provides a generic "name in, implementation out" registry that backs the interchangeable-provider seams (antibot, analytics, OAuth, and others). It only stores and looks up implementations. Whether an unknown name throws or resolves to `undefined` is left to each caller.

## Key elements
- **`ProviderRegistry<T>`**: the interface every registry exposes.
  - `register(name, provider)` adds an implementation, or overrides one in a test.
  - `names()` lists registered names in insertion order.
  - `resolve(name)` returns the implementation, or `undefined`.
- **`createProviderRegistry(initial?)`**: builds a private registry backed by a new `Map`, seeded from a record. `T` is unconstrained. It can be a plain implementation or a lazy factory such as `() => OAuthProvider | undefined`, and the registry never invokes `T`.
- **`createSharedProviderRegistry(name, initial?)`**: builds a process-wide registry. Its `Map` is stored on `globalThis` under `Symbol.for("boilerplate-node-backend.provider-registry.<name>")`. Two calls with the same `name` get the same underlying map. `initial` is applied only by the call that creates the map.
- **`requireProvider(registry, variable, name, developmentNames?)`**: strict resolution for ports where a typo must not silently downgrade a control.
  - It returns the provider, or throws `Unknown <variable>: "<name>". Allowed: ...`, listing the registered names.
  - If `name` is in `developmentNames`, the error says it is a development double loaded only when `NODE_ENV=development`.
- `registryOver` is a private helper that wraps a `Map` in the `ProviderRegistry` interface.

## Relationships
- Registry consumers named in the graph are the antibot providers (`src/infrastructure/adapters/antibot-providers/index.ts`), analytics (`src/infrastructure/observability/analytics/index.ts`), OAuth providers (`src/modules/account/oauth/providers/index.ts`), invoicing providers (`src/modules/invoicing/providers/index.ts`), and payments providers (`src/modules/payments/providers/index.ts` and `src/modules/payments/providers/registry.ts`). The mail transports (`src/infrastructure/adapters/mail-transports.ts`) and `src/infrastructure/adapters/pinned-https.ts` are also neighbors. The file's own docs name antibot, analytics, and OAuth as sharing this shape. They also describe fake providers and mail logs as the doubles that need the shared registry.
- `tests/unit/infrastructure/runtime/provider-registry.test.ts` covers this file.
- `src/infrastructure/runtime/settle.ts` is a sibling runtime utility. The file content shows no direct interaction with it.

## Notes
- Choosing between `resolve()` (lenient, e.g. OAuth where "not configured" is routine) and `requireProvider` (strict, e.g. antibot and analytics) is the caller's decision. The doc comment says the app tier probes strict ports at boot so a typo fails there instead of on the first request.
- The shared registry exists because `jest.resetModules` or `isolateModules` re-evaluates the module and would empty a private map. Doubles are registered once before the app loads, for example by development doubles or jest `setupFiles`. Using `globalThis` mirrors the config store's state (`src/infrastructure/config/store.ts`).
- `register` overwrites silently, since it uses `Map.set`.
