---
source: tests/unit/infrastructure/persistence/report.test.ts
source_sha256: e0336cbaa6baa12d314b50c65349fca656f09861428796504d8ffa8592c02b34
context_sha256: 201ac2e1f180c1988ab21aefed136a4b8909714ccd167731a27f0f2b4319bc3d
generated_at: 2026-12-14T16:29:01.420091+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/persistence/report.test.ts

## Purpose
Unit tests for `bucketOf` from `src/infrastructure/persistence/report.ts`, the helper that builds the `$dateTrunc` expression used to bucket every grouped read. The file's main focus is the `startOfWeek` option, which only applies to the `week` unit and is set to Monday.

## Key elements
- `window(interval)`: local test helper that builds a report window. It spans 2026-01-01 to 2026-02-01 UTC, uses the given `'day' | 'week' | 'month'` interval, and uses the `Europe/Rome` time zone.
- `describe('bucketOf')` with two tests:
  - Truncation: `bucketOf('$paidAt', window('day'))` equals `{ $dateTrunc: { date: '$paidAt', unit: 'day', timezone: 'Europe/Rome' } }`. This shows that the unit and time zone come from the window.
  - Week start: for `week`, the `$dateTrunc` object matches `unit: 'week'` and `startOfWeek: 'monday'`. For `month`, it has no `startOfWeek` property.

## Relationships
- Imports `bucketOf` from `@infrastructure/persistence/report` (`src/infrastructure/persistence/report.ts`), the only module under test. It is exercised purely on its returned expression, so no database is involved.

## Notes
- The `day` test uses `toEqual` on the whole expression, so any extra key for `day` would fail it. The `startOfWeek` presence checks use `toMatchObject` and `not.toHaveProperty`.
- Only `day`, `week` and `month` are covered. The `week` and `month` cases check only the `startOfWeek` assertions and not the other fields.
