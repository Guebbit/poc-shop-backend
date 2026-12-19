---
source: src/types/index.ts
source_sha256: 876e3c6c3d357027120a0bf6de9ea89acfc38b7e8cfc0171935f62ba1dfabeb2
context_sha256: bbf1db195a36d30002bf878d69f4d98a3311fab05de46052e2fc1226dc474ad0
generated_at: 2026-12-19T12:29:51.207666+00:00
model: claude-code:claude-sonnet-5-5
---

# src/types/index.ts

## Purpose
The public type barrel (`@types`). It gives consumers a single import path for types that originate in three places: generated API models, generated AsyncAPI types, and hand-written auth and utility types. Consumers don't need to know which source a type comes from.

## Key elements
- `export * from '@api/models'`: re-exports the generated API models.
- `export * from './asyncapi.generated'`: re-exports the generated AsyncAPI types. `npm run gen:asyncapi` writes this file from `asyncapi.yaml`.
- Auth context types, from `./auth-context`:
  - `AuthContext`, `AuthorizationScope`
  - `Caller`, `CallerContext`, `PlatformCaller`, `TenantCaller`, `TenantCallerContext`
  - `Resolution`, `ResolveMissReason`, `ResolveOptions`
  - `SessionClock`
- `AUTHORIZATION_SCOPES`: the only runtime value in the barrel. It exposes the scopes so a schema's `enum` can use them.
- `SameMembers` (from `./same-members`): a compile-time check that two unions have the same members.
- `ServerImageFields`, `WithServerImage` (from `./server-image`): the server-decided image half of a write. The wire `imageUrl` is `null`-only.
- `RateLimitBudget` (from `./rate-limit-budget`): a module's rate-limit budget data. It is shared between the `src/kernel/registry.ts` manifest field and infrastructure's own limiter factory, and infrastructure may not import kernel.

## Relationships
The file's own content doesn't show which neighbors import what. The graph lists scenarios, scripts, `src/app` and `src/infrastructure/adapters` files (such as `config-routes.ts`, `workers.ts`, `email.worker.ts` and the image adapters) as related. Presumably they consume these types through this barrel.

The file does show these links:
- It depends on `@api/models`, `./auth-context`, `./same-members`, `./server-image` and `./rate-limit-budget`, and it re-exports the generated AsyncAPI types.
- It is the place where `RateLimitBudget` is shared between kernel and infrastructure without infrastructure importing kernel.

## Notes
- Only `AUTHORIZATION_SCOPES` is a value export. Everything else is `export type` or a generated re-export.
- `./asyncapi.generated` is generated, so don't edit it by hand. Per the file's comment, the paired frontend names its own generated file the same way, from its own copy of the shared half.
- The `@api/models` and `./asyncapi.generated` wildcard re-exports mean any name they export is part of this barrel's surface.
