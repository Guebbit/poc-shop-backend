---
source: src/modules/audit-logs/index.ts
source_sha256: c9ed82e65e326a3d36cc0fcd7abb78338a856bccc0ae24c46bc7cbf47d720cc0
context_sha256: b2660cce31529e04ef15f275910f990df12cdefa4ef52d5c3608f33eef63d54b
generated_at: 2026-12-19T11:21:01.424859+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/index.ts

## Purpose
Public barrel for the audit-logs module. Per its doc comment, it is the only surface sibling modules may import. It re-exports the module's service API and its model types, so other code doesn't reach into internal files. The comment says `module.ts` registers the write path from its `onRegistered` hook.

## Key elements
- `export * from './service'`: re-exports every runtime export of `service.ts`.
- `export type * from './model'`: re-exports the types from `model.ts`. They are type-only, so nothing from the model reaches runtime through this barrel.

## Relationships
- `./service`: all of its exports are re-exported here.
- `./model`: its types are re-exported here as type-only.
- `src/modules/observability/controllers/get-observability-audit.ts`: a sibling module's controller, so it is a consumer that should import through this barrel. I can't confirm its exact imports from this file.
- `src/modules/observability/tests/contract/api.contract.test.ts` and `tests/integration/tenant-refusals.test.ts`: these are linked in the dependency graph. I can't tell from this file what they use.

## Notes
- The file has no logic of its own. What the module exposes is set by what `service.ts` exports and what `model.ts` declares.
- The doc comment links to `docs/modules/audit-logs.md#its-neighbourhood` and to `docs/understand/strategic-ddd.md`. The latter describes the barrel as the module's "published language".
