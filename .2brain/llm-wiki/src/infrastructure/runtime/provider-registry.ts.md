---
source: src/infrastructure/runtime/provider-registry.ts
source_sha256: 5f9519a4eb156f5d055765d97bbd28d2d0cba26b1a347fa3685c02e882231d80
context_sha256: de4c165219f7e9255cf206c4fe9b9c6ef3a4e097f4070a9b7f1ca262e309b971
generated_at: 2026-12-19T11:05:40.127132+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/runtime/provider-registry.ts

## Purpose
Provides a small "name in, implementation out" registry that antibot, analytics, OAuth and other ports share, so the lookup shape is written once. The registry only stores and looks up. Whether an unknown name throws or resolves to `undefined` is left to each caller.

## Key elements
- **`ProviderRegistry<T>`**: the interface every registry exposes.
  - `register(name, provider)` adds an implementation, or overrides one in a test.
  - `names()` lists registered names in insertion order.
  - `resolve(name)` returns the implementation, or `undefined` if none is registered.
- **`createProviderRegistry(initial?)`**: builds a private registry backed by a new `Map`, seeded from a record. `T` is unconstrained. It can be a plain implementation or a lazy factory such as `() => OAuthProvider | undefined`. The registry never invokes `T`.
- **`createSharedProviderRegistry(name, initial?)`**: builds a registry whose backing `Map` lives on `globalThis`. The slot key is `Symbol.for("boilerplate-node-backend.provider-registry.<name>")`. Every module copy in the process that uses the same `name` shares the same map. `initial` is applied only by the call that creates the map.
- **`requireProvider(registry, variable, name, developmentNames?)`**: strict resolution for ports where a typo must not silently downgrade a control. It returns the provider or throws an `Error`.
  - If the name is in `developmentNames`, the message says it is a development double, loaded only when `NODE_ENV=development`.
  - Otherwise the message is `Unknown <variable>: "<name>". Allowed: <names>.`

## Relationships
The file has no imports. The module doc and the code comments name these consumers:
- Antibot, analytics and OAuth are named as the ports that share this shape. The neighbors `src/infrastructure/adapters/antibot-providers/index.ts`, `src/infrastructure/observability/analytics/index.ts` and `src/modules/account/oauth/providers/index.ts` correspond to them. The doc says antibot and analytics use the throwing policy and OAuth uses the `undefined` policy.
- The shared registry exists for registrations made before the app loads, such as development doubles or jest `setupFiles`. These must survive module-registry resets and isolation in tests. The code comment names a fake provider and a mail log as examples, which likely relate to `src/infrastructure/adapters/mail-transports.ts`.
- `tests/unit/infrastructure/runtime/provider-registry.test.ts` is its unit test.
- The doc comments say the app tier probes `requireProvider` at boot, so that a bad selector fails at startup and not on the first request.

## Notes
- Calling `register` with an existing name replaces the previous entry.
- `createSharedProviderRegistry` ignores `initial` when the named registry already exists.
- The shared registry uses the same `globalThis` approach as the config store (`src/infrastructure/config/store.ts`).
- Anything that calls `resolve` directly must handle `undefined`. Callers that need a refusal should go through `requireProvider`.
