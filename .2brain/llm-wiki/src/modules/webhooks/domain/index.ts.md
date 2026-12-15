---
source: src/modules/webhooks/domain/index.ts
source_sha256: f0569f96f34e7db3102e3e774ed2eebf9ab82736b60acd51af21b76691982a27
context_sha256: a4943d940ad4ede037ba1858ded955726c87c3db6084148e014421e226d233f5
generated_at: 2026-12-14T14:52:46.696133+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/domain/index.ts

## Purpose
Barrel file for the webhooks module's pure domain rules. It re-exports the contents of two files, `src/modules/webhooks/domain/backoff.ts` and `src/modules/webhooks/domain/event-filter.ts`, as a single flat surface. The header comment says it uses flat re-exports rather than namespaces because two files carry little risk of a name collision.

## Key elements
- **From `./backoff`:**
  - `WEBHOOK_RETRY_DELAYS_MS`, `WEBHOOK_MAX_ATTEMPTS`, `WEBHOOK_MAX_CONSECUTIVE_FAILURES` and `WEBHOOK_MIN_FAILING_MS` are the retry and auto-disable constants.
  - `nextRetryDelayMs` and `nextAttemptAt` are the retry scheduling functions.
  - `shouldAutoDisable` is the auto-disable decision function.
- **From `./event-filter`:**
  - `matchesEventFilter` is the event filter matcher.
  - `ALL_EVENTS` is a constant.

The file defines no logic of its own.

## Relationships
- Re-exports from `src/modules/webhooks/domain/backoff.ts` and `src/modules/webhooks/domain/event-filter.ts`.
- The unit tests `src/modules/webhooks/tests/unit/backoff.test.ts` and `src/modules/webhooks/tests/unit/event-filter.test.ts` correspond to those two source files.
- The neighbor list also includes `src/modules/webhooks/services/attempt.ts`, `src/modules/webhooks/services/catalog.ts`, `src/modules/webhooks/services/publish.ts`, `src/modules/webhooks/index.ts`, `src/modules/webhooks/tests/integration/delivery.test.ts` and `tests/support/webhook-auto-disable.ts`. The file content doesn't show how each of them uses this barrel.

## Notes
- New domain rules need an explicit export line here to be part of the flat surface.
- The header points to `docs/understand/domain-layer.md#where-does-this-go` for guidance on what belongs in the domain layer.
