---
source: src/modules/tasks/tests/unit/system-openings.test.ts
source_sha256: 153c169178209b4651ee22315a532aad761612c01a0a5a4e3633334fb2ba4b26
context_sha256: b59a288e35fb24a96af2ef66cabf0784f287edc6ab545b28799ef031d8e63ca3
generated_at: 2026-12-19T12:16:41.893058+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/unit/system-openings.test.ts

## Purpose
Pure unit tests (no mocks, no database) for what the `tasks` module itself holds about an "opening": the definitions in `src/modules/tasks/domain/system.ts` and the `clear` function. Openers owned by other modules are tested beside those modules, not here.

## Key elements
- `NOW`: fixed instant (`2030-05-01T10:00:00Z`) that openings are judged at.
- `opening`: a sample `SystemOpening` of a kind `tasks` owns (`TaskKind.export_failed`, route set `UserErasure`, a `user` link with id `u1`, `dueAt` = `NOW`).
- `an opening` test: checks that the opening's kind is a real `TaskKind` value, that its `routeSet` matches the name of a set in `PERMISSION_SETS`, and that `openKeyOf(kind, link)` returns `export_failed:user:u1`.
- `clear — the system closes what the situation no longer owes` test: checks that `clear(NOW)` returns `{ set: { status: 'resolved', resolution: 'cleared', closedAt: NOW }, unset: ['openKey'] }`.

## Relationships
- `@kernel/permissions` (`src/kernel/permissions.ts`): supplies `PERMISSION_SETS`, which the test uses to confirm the opening's `routeSet` is declared.
- `@types` (`src/types/index.ts`): supplies the `TaskKind` and `TaskLinkType` enums.
- `../../domain` (`src/modules/tasks/domain/index.ts`): the barrel from which `clear`, `openKeyOf` and the `SystemOpening` type are imported. These are presumably defined in `system.ts` and `lifecycle.ts`, which are graph neighbors, but the test doesn't import them directly.

## Notes
- The `clear` test fixes the shape of the update: it stamps `closedAt` and unsets `openKey`, which is the dedup key. The opening key format is `kind:linkType:linkId`.
