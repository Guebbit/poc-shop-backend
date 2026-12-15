---
source: src/types/index.ts
generated_at: 2026-12-14T15:15:13.497630+00:00
model: claude-code:claude-sonnet-5-5
---

# src/types/index.ts

## Purpose
The public type barrel for the project. It re-exports generated API models, generated AsyncAPI types, and hand-written auth, utility and rate-limit types. Consumers import from one path (`@types`) and don't need to know which source a type comes from.

## Key elements
- `export * from '@api/models'`: re-exports the generated API models.
- `export * from './asyncapi.generated'`: re-exports the generated AsyncAPI types. `npm run gen:asyncapi` writes this file from `asyncapi.yaml`.
- Auth context types, from `./auth-context`: `AuthContext`, `AuthorizationScope`, `Caller`, `CallerContext`, `Resolution`, `ResolveMissReason`, `ResolveOptions`, `SessionClock`, `PlatformCaller`, `TenantCaller` and `TenantCallerContext`.
- `AUTHORIZATION_SCOPES`: a runtime value, not a type. It lets a schema's `enum` use the scopes.
- `SameMembers` (from `./same-members`): a compile-time check that two unions have the same members.
- `ServerImageFields` and `WithServerImage` (from `./server-image`): the server-decided image half of a write. The wire `imageUrl` is `null`-only.
- `RateLimitBudget` (from `./rate-limit-budget`): a module's rate-limit budget data. It is shared between the `src/kernel/registry.ts` manifest field and infrastructure's limiter factory, which may not import kernel.

## Relationships
The file has no logic of its own. It only re-exports from `@api/models`, `./asyncapi.generated`, `./auth-context`, `./same-members`, `./server-image` and `./rate-limit-budget`. The listed neighbors (scenarios, scripts, `src/app`, infrastructure adapters such as the email worker and the image store/signatures) sit on the other side of the dependency graph, so they are consumers of this barrel. This file's content doesn't show which specific types each of them uses.

## Notes
- Apart from `AUTHORIZATION_SCOPES`, the hand-written exports use `export type`, so they leave no runtime output.
- The `./asyncapi.generated` file is generated. Edit `asyncapi.yaml` and re-run `npm run gen:asyncapi` rather than editing the generated file.
- The paired frontend names its own generated file the same way, from its own copy of the shared half.
- `RateLimitBudget` lives here because infrastructure may not import kernel.
