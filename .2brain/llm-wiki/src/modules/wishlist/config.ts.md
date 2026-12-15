---
source: src/modules/wishlist/config.ts
source_sha256: 40348e4351133134bc2e54d838bc29ff2497a5bf78c107337f672dcd111eb30b
context_sha256: 323921cc375ece573ff9fcf4a998c7dba2251e4867554378b302b851c96a3a9c
generated_at: 2026-12-14T15:03:02.158665+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/config.ts

## Purpose
Defines the wishlist module's single configuration setting: the maximum number of products one wishlist may hold. It exists so that `GET /wishlist`, which is never paginated, stays small. The default of 250 matches commercetools' shopping-list limit and sits under Zalando's "few hundred" (#159).

## Key elements
- `wishlistConfig`: a config object created with `defineConfig`, named `'wishlist'`. Its shape has one field, `NODE_WISHLIST_MAX`, declared as `int({ default: 250, min: 1, max: 250 })`.
- `wishlistMax()`: a typed accessor that returns `wishlistConfig().NODE_WISHLIST_MAX`, the cap on lines per wishlist (1 to 250).

## Relationships
- `src/infrastructure/config/define.ts`: provides `defineConfig`, which builds `wishlistConfig`.
- `src/infrastructure/config/fields.ts`: provides the `int` field builder used for `NODE_WISHLIST_MAX`.
- `src/modules/wishlist/module.ts` and `src/modules/wishlist/repository.ts`: neighbors in the dependency graph. This file doesn't import them, and their use of the config isn't visible here. Presumably they consume the cap, most likely through `wishlistMax()`.

## Notes
- The hard `max: 250` is deliberate. It keeps "never paginated" true whatever value an operator sets, so the cap can be lowered but not raised past 250.
- The setting is read from the `NODE_WISHLIST_MAX` environment-style key, which is the name of the field in the shape.
- Further docs are referenced in the file: `docs/operate/configuration.md#who-owns-what` and `docs/modules/wishlist.md#the-cap`.
