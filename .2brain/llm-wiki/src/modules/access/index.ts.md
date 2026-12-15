---
source: src/modules/access/index.ts
source_sha256: 72439cfe6174e0be4c61fc4deebb0260198c9ad48d882a274a8e56890ce57cbd
context_sha256: c048bf02a015b1c26388722b5e4a1126a3bf60a3e3940fe219c76c3ada206b2d
generated_at: 2026-12-14T11:22:44.411455+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/index.ts

## Purpose
Public barrel for the Access module. Per its doc comment, it is the only surface a sibling module may import. It re-exports the module's services and pure domain rules, and exposes the model's document types as types only.

## Key elements
- `export * from './services'`: publishes the module's services.
- `export * from './domain'`: publishes the pure rules in `domain/`.
- `export type * from './model'`: publishes model types only, including `TenantDocument` and `MembershipDocument`. The runtime schemas stay unpublished.

## Relationships
- Re-exports `src/modules/access/services/index.ts`, `src/modules/access/domain/index.ts` and `src/modules/access/model.ts` (types only).
- The account module files in the neighbor list (`roles.ts`, `two-factor-enrollment.ts`, `session/*`, and several tests) and `src/modules/api-keys/services/resolver.ts` appear to be sibling-module consumers. They are the kind of importer this barrel is meant to serve. The file itself doesn't show which symbols they use.
- `scenarios/access-model.ts` is also listed as a graph neighbor. The file content doesn't show how it relates to this barrel.

## Notes
- `repository.ts` and the runtime schemas in `model.ts` are deliberately not exported, which matches the convention for every module.
- The doc comment links to `docs/understand/authorization.md#where-it-lives` and `docs/understand/strategic-ddd.md`. The strategic-ddd link points to the section on the "published language" barrel.
