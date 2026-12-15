---
source: src/modules/returns/services/retention.ts
source_sha256: c8c4465d5c065a3ec17d45af75ea56487d487a314022cf34573f263e2d31c9e9
context_sha256: b1f96a7dd9a9042802e57d383ac688ce21889f07180b0edc2f88b9184cbf5d6b
generated_at: 2026-12-14T14:05:40.750630+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/services/retention.ts

## Purpose
Implements the retention policy for free text on returns. A return row is a legal record and is kept. Only the text a person typed, or staff wrote about them, is wiped once the return has been quiet long enough. The file backs the `reap:returns` sweep.

## Key elements
- `scrubReturnText(): Promise<number>` is the only export.
  - It computes a cutoff of `Date.now() - returnTextRetentionDays() * DAY_MS`.
  - It calls `returnRepository.scrubFreeTextBefore(cutoff)`, which unsets `note` and `declineMessage` on returns whose `updatedAt` is older than the cutoff.
  - It resolves to the number of returns that lost their text.
  - If that count is above 0, it logs an info message with `scrubbed`.

## Relationships
- `src/modules/returns/repository.ts`: the file imports `returnRepository` from it and calls its `scrubFreeTextBefore` method to do the actual wipe. This file only supplies the cutoff date.
- `src/modules/returns/config.ts`: `returnTextRetentionDays()` supplies the retention window. The doc comment names the env var as `NODE_RETURN_TEXT_RETENTION_DAYS`.
- `src/domain-primitives/time.ts`: `DAY_MS` converts days to milliseconds.
- `src/infrastructure/adapters/logger.ts`: used for the info log when something was scrubbed.

## Notes
- Age is measured from `updatedAt`, not the closing date. An approved return whose goods never arrive is wiped like any other once staff leave it quiet for long enough.
- The reason code is not free text and is not wiped.
- The retention window is read on every call, not cached at import time.
- Nothing is logged when zero returns are scrubbed. The log line carries a Stryker mutation-testing disable comment.
- The module doc points to `docs/understand/data-retention-holds.md#free-text-on-returns` for the policy background.
