---
source: src/modules/delivery/config.ts
source_sha256: 70b54506990d576e23fceab88e4aa218901308a7ee5cba2ea45f9e46fd71a8f7
context_sha256: 7f98b385f4524c01f86805a3296f80599eaaf29f1ec11a7251710612ede813d8
generated_at: 2026-12-14T12:28:46.707528+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/config.ts

## Purpose
Defines the `delivery` module's configuration: how long a hold note (staff's free-text note on a hold) is kept after its fulfillment order last changed. The value is read on each call rather than cached, following an existing config pattern that the file's header comment cites. This lets tests vary it per case.

## Key elements
- `deliveryConfig`: the result of `defineConfig({ name: 'delivery', shape: {...} })`. It is called as a function to get the config values. Its one field is `NODE_HOLD_NOTE_RETENTION_DAYS`, an `int` with default `365` and minimum `1`.
- `holdNoteRetentionDays()`: returns `deliveryConfig().NODE_HOLD_NOTE_RETENTION_DAYS` as whole days. This is how long a fulfillment order may go unchanged before `reap:delivery` unsets its `holdNote`.

## Relationships
- Uses `defineConfig` from `src/infrastructure/config/define.ts` to declare the config.
- Uses the `int` field builder from `src/infrastructure/config/fields.ts` to declare and validate the setting.
- `src/modules/delivery/services/retention.ts` is a related neighbor. The retention setting's purpose is the `reap:delivery` hold-note cleanup, so that service is the likely consumer of `holdNoteRetentionDays()`. This file doesn't show the import.
- `src/modules/delivery/module.ts` is also a neighbor. This file doesn't show how the module uses the config.

## Notes
- Call `holdNoteRetentionDays()` at the point of use instead of storing its result in a module-level constant. Storing it would defeat the per-call read.
- Further documentation: `docs/modules/delivery.md#configuration` and `docs/understand/data-retention-holds.md#free-text-on-holds`.
