---
source: src/modules/antibot/index.ts
source_sha256: 0facc8744803abb9d7dcca634642fd1b44fbe27a93a4d5acb389015bed7180cd
context_sha256: 2a8ed16d8c93df1758937be7fd4d845aa7c24a29293cd65c309111f43ed6708f
generated_at: 2026-12-14T12:05:34.937879+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/antibot/index.ts

## Purpose
Public barrel for the `antibot` module. It is the only surface a sibling module may import. It publishes the service that `GET /config` composes. Everything else the module owns stays internal.

## Key elements
- `export * from './service'` is the file's only statement. It re-exports everything the service exposes.

## Relationships
- `src/modules/antibot/service.ts`: the sole source of the barrel's exports. Whatever `service.ts` exports becomes the module's public API.

## Notes
- The module's wiring (`module.ts`, `routes.ts`, `controllers/`) is deliberately not re-exported.
- The human-challenge gate is not part of this module's public surface. It is a cross-cutting middleware, `humanChallengeGate`. `account` and `tasks` depend directly on `infrastructure/http/middlewares/human-challenge` and `infrastructure/adapters/antibot`, not on this module.
- Because the export is a wildcard, anything newly exported from `service.ts` becomes public automatically.
- The file's doc comment points to `docs/modules/antibot.md#its-neighbourhood` and `docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel` for the rationale.
