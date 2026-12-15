---
source: src/modules/tasks/tests/unit/system-openings.test.ts
source_sha256: c51788479da18e2879a4907d7a6fc7ee4a21b3ceae5fb0bf3d79cff6fe0125d1
context_sha256: b59a288e35fb24a96af2ef66cabf0784f287edc6ab545b28799ef031d8e63ca3
generated_at: 2026-12-14T14:31:47.732494+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/unit/system-openings.test.ts

## Purpose
Pure unit tests (no mocks, no database) for the openings that the `tasks` module itself owns, defined in `src/modules/tasks/domain/system.ts`. It checks what each situation opens: kind, linked record, route set, subject, due date, and message content. It also tests `clear`, which closes an opening when the situation no longer owes it. Per the header comment, a module's own openers are tested beside the module that owns them.

## Key elements
- `NOW` — fixed instant (`2030-05-01T10:00:00Z`) that all openings are judged at.
- `all` — table of `[name, SystemOpening]` pairs, currently only `export failed`, built with `exportFailedOpening({ userId: 'u1', exportId: 'e1' }, NOW)`. It drives the `it.each` checks.
- Per-opening checks (over `all`):
  - `kind` is a member of `TaskKind`.
  - `routeSet` names a set in `PERMISSION_SETS`.
  - `openKeyOf(kind, link)` equals `` `${kind}:${link.type}:${link.id}` ``.
  - `dueAt` is exactly 72 hours after `NOW`.
  - `message` contains no `@` (ids only, no address or name).
- Export-specific tests:
  - A failed export routes to `UserErasure` with link `{ type: TaskLinkType.export, id: 'e1' }`.
  - `subjectId` is the user id (`u1`).
- `clear(NOW)` test — expects `{ set: { status: 'resolved', resolution: 'cleared', closedAt: NOW }, unset: ['openKey'] }`.

## Relationships
- `src/modules/tasks/domain/system.ts` — source of `exportFailedOpening` and the `SystemOpening` type, imported via the domain barrel (`../../domain`).
- `src/modules/tasks/domain/index.ts` — barrel the test imports `clear`, `exportFailedOpening`, `openKeyOf` and `SystemOpening` from.
- `src/modules/tasks/domain/lifecycle.ts` — presumably where `clear` and `openKeyOf` live; the test reaches them only through the barrel.
- `src/kernel/permissions.ts` — provides `PERMISSION_SETS`, used to confirm an opening's `routeSet` is a declared set.
- `src/types/index.ts` — provides the `TaskKind` and `TaskLinkType` enums.

## Notes
- Adding a new system opening means adding it to the `all` table so it gets the shared kind, route set, open-key, due-date and no-`@` checks. Opening-specific routing still needs its own test.
- The 72-hour due window is asserted for every entry in `all`, so any opening with a different window would fail that test.
