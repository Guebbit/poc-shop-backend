---
source: src/modules/account-tasks/index.ts
source_sha256: dec599dcd726ff09d3dad35c8d89ebc316c77d125ec675831ded427aeb13954a
context_sha256: 763fb7f549189c14461ab284688b01c4ef2ca774c7dc207924a1da6594f6fb51
generated_at: 2026-12-19T11:11:17.624743+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account-tasks/index.ts

## Purpose
Public barrel for the account-tasks module. Per its doc comment, it is the only surface a sibling module may import. The module owns no event of its own, so what it publishes is the opening rule (domain) and the service.

## Key elements
- `export * from './domain'`: re-exports the domain layer, described in the file's comment as the "opening rule".
- `export * from './services'`: re-exports the service layer.

The file defines no logic of its own.

## Relationships
- `src/modules/account-tasks/domain/index.ts`: its exports are re-exported unchanged.
- `src/modules/account-tasks/services/index.ts`: its exports are re-exported unchanged.

## Notes
- Anything not re-exported here is not part of the module's public surface. Sibling modules should import from this barrel and not from the internal `domain` or `services` paths.
- Because both re-exports use `export *`, the public API is whatever those two sub-barrels export. Adding or removing exports there changes this module's surface automatically.
- The doc comment links to `docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel` and `docs/modules/account-tasks.md#its-neighbourhood` for background.
