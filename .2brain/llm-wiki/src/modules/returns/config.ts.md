---
source: src/modules/returns/config.ts
source_sha256: 75aefce741214d8d8e732a95e81bfe803a7935d9fb7a8078560b7d93a2fc080f
context_sha256: edcb8952c50a70685a21a88bca82079f8d72388e0195f3650c33b003db621e34
generated_at: 2026-12-14T13:59:32.308818+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/config.ts

## Purpose
Defines the `returns` module's configuration: the retention window for free text stored on returns. The value is read on each call rather than cached at import time. The file's header comment describes this as a pattern set by another module's config, so tests can vary it per case.

## Key elements
- `returnsConfig`: the config accessor, built with `defineConfig({ name: 'returns', shape: ... })`. Its shape has one field, `NODE_RETURN_TEXT_RETENTION_DAYS`, declared with `int({ default: 1095, min: 1 })`. That is a default of 1095 days (about 3 years) and a minimum of 1.
- `returnTextRetentionDays()`: returns `returnsConfig().NODE_RETURN_TEXT_RETENTION_DAYS` as a number. It is the number of days a return may go unchanged before `reap:returns` unsets its `note` and `declineMessage`.

## Relationships
- Uses `defineConfig` from `src/infrastructure/config/define.ts` to build the config.
- Uses the `int` field helper from `src/infrastructure/config/fields.ts` to declare the env-backed field.
- `src/modules/returns/module.ts` and `src/modules/returns/services/retention.ts` are graph neighbors of this file. The file's own content does not show how they use it. By its doc comment, `returnTextRetentionDays` serves the `reap:returns` retention job.

## Notes
- `returnsConfig()` is called each time `returnTextRetentionDays()` runs. Nothing is read at module load, which is what lets tests change the value per case.
- The doc comments point to `docs/modules/returns.md#configuration` and `docs/understand/data-retention-holds.md#free-text-on-returns` for background.
