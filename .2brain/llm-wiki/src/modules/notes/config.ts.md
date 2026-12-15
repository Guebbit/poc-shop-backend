---
source: src/modules/notes/config.ts
source_sha256: 6944cb59865692bad95a6ed62c63566b716fc1c76384845c77105bdf546dcdc8
context_sha256: 700748b39f96640ac7985e28846099ee9c4934f8fbf418b512752e031825a021
generated_at: 2026-12-14T12:57:55.803709+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/config.ts

## Purpose
Declares the notes module's environment variables in one place, typed and validated at boot. Per the file's header, no other file reads `process.env`. The only setting here is the maximum length of a note body.

## Key elements
- `notesConfig`: the result of `defineConfig({ name: 'notes', shape: {...} })`, the notes module's slice of the environment.
  - `NODE_NOTE_BODY_MAX_LENGTH`: an `int` field with default `5000`, minimum `1` and maximum `20_000`. It sets the longest body a note may have.

## Relationships
- `src/infrastructure/config/define.ts`: provides `defineConfig`, which builds `notesConfig`.
- `src/infrastructure/config/fields.ts`: provides the `int` field builder used for the body-length setting.
- `src/modules/notes/module.ts` and `src/modules/notes/services/crud.ts`: graph neighbors of this file. The visible content doesn't show how they use it. Presumably they consume `notesConfig`, but that isn't confirmed here.

## Notes
- Bounds are enforced by the `int` field options (`min: 1`, `max: 20_000`). If the value is unset, `5000` applies.
- To add another notes setting, add it to the `shape` object here rather than reading `process.env` elsewhere.
- The header points to `docs/operate/configuration.md#who-owns-what` for the config ownership conventions.
