---
source: src/modules/audit-logs/index.ts
source_sha256: c9ed82e65e326a3d36cc0fcd7abb78338a856bccc0ae24c46bc7cbf47d720cc0
context_sha256: 9178c8a3bed5150dfb07dfc8622286b3aa25cbccb47a8b4d118c252c412831da
generated_at: 2026-12-14T12:13:16.160263+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/index.ts

## Purpose
Public barrel for the audit-logs module. It is documented as the only surface a sibling module may import. It re-exports the module's service API and its model types, so consumers don't reach into internal files.

## Key elements
- `export * from './service'`: re-exports everything the service module exports, as runtime values.
- `export type * from './model'`: re-exports the model's exports as types only. No runtime values pass through from `model.ts`.

## Relationships
- `./service` (`service.ts`): all of its exports are surfaced through this barrel.
- `./model` (`model.ts`): its exports are surfaced as types only.
- `src/modules/observability/controllers/get-observability-audit.ts` and `src/modules/observability/tests/contract/api.contract.test.ts` are listed as graph neighbors in the observability module. They sit outside audit-logs, so under the barrel rule they should import from this file. The barrel itself doesn't show how they use it.

## Notes
- The header comment says `module.ts` registers the write path from its `onRegistered` hook. That wiring is not in this file, and `module.ts` is not re-exported here.
- The header links to `docs/modules/audit-logs.md#its-neighbourhood` and `docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel`, which describe the barrel convention.
- The file holds no logic. Changing what the module exposes means changing these two export lines or the exports of the files they point to.
