---
source: src/types/index.ts
source_sha256: 876e3c6c3d357027120a0bf6de9ea89acfc38b7e8cfc0171935f62ba1dfabeb2
context_sha256: bbf1db195a36d30002bf878d69f4d98a3311fab05de46052e2fc1226dc474ad0
generated_at: 2026-12-15T06:36:25.745636+00:00
model: claude-code:claude-sonnet-5-5
---

# src/types/index.ts

## Purpose
The public type barrel. It gives consumers one import path (`@types`) for generated API models, generated AsyncAPI types, and a few hand-written shared types (auth context, union-check helper, server-image fields, rate-limit budget). Callers don't need to know which source a type comes from.

## Key elements
- `export * from '@api/models'`: re-exports the generated API models.
- `export * from './asyncapi.generated'`: re-exports the generated AsyncAPI types. `npm run gen:asyncapi` writes this file from `asyncapi.yaml`.
- Auth context types from `./auth-context`: `AuthContext`, `AuthorizationScope`, `Caller`, `CallerContext`, `Resolution`, `ResolveMissReason`, `ResolveOptions`, `SessionClock`, `PlatformCaller`, `TenantCaller`, `TenantCallerContext`. The file's comment calls this a transport-safe user representation (DIP).
- `AUTHORIZATION_SCOPES`: the only value export from `auth-context`. It exposes the scopes as a value that a schema's `enum` can use.
- `SameMembers`: a compile-time check that two unions have the same members (from `./same-members`).
- `ServerImageFields`, `WithServerImage`: the server-decided image half of a write. The wire `imageUrl` is `null`-only (from `./server-image`).
- `RateLimitBudget`: a module's rate-limit budget data (from `./rate-limit-budget`). It is shared between the `src/kernel/registry.ts` manifest field and infrastructure's limiter factory, which may not import kernel.

## Relationships
The listed neighbors are files that depend on this barrel, and they import types from it. They include scenarios, scripts (permission-security contract, rate-limit-budget and role-matrix doc generators), `src/app` (config-routes, workers) and infrastructure adapters (email worker, image signatures, image store). The file itself imports only from its own sibling modules and from `@api/models`.

## Notes
- Apart from `AUTHORIZATION_SCOPES`, everything exported from the hand-written modules is type-only (`export type`).
- `./asyncapi.generated` is generated, so don't edit it by hand. The paired frontend names its own generated file the same way, from its own copy of the shared half.
- `RateLimitBudget` is exposed here so that infrastructure can use it without importing kernel.
