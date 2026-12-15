---
source: src/app/boot-rendering.ts
source_sha256: eb54076b2cd1194277acfd80f7accbec4e3c15b0436c228fea56e98f6d19dfcd
context_sha256: ba328f9c0dab698e779232f3fe2d94e2c1e11fec9e175152fac95c057b3dc371
generated_at: 2026-12-14T10:42:06.223678+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/boot-rendering.ts

## Purpose
Boots the layer that turns keys into human-readable text: translation files, mail templates, and admin-edited copy overrides. The web app and every scheduled job call it, so a mail reads the same wherever it is built. It must run after `registerModules` (on a tier with the `locales` module, that module's `onRegistered` installs the overlay reader) and after the database connects, because the overlay is read from the database.

## Key elements
- `bootRendering(): Promise<void>` — the only export. It runs three steps in sequence:
  1. `bootI18n(enabledModuleDirectories('locales'))` loads translation files from each enabled module's locales directory.
  2. `registerTemplateDirectories(enabledModuleDirectories('templates'))` registers mail template directories.
  3. `refreshLocaleOverrides()` layers the admin's edits on top of the loaded resources.

## Relationships
- `src/modules.ts` — supplies `enabledModuleDirectories('locales' | 'templates')`, the per-module paths.
- `src/infrastructure/i18n` (`index.ts`, with `boot.ts` and `overrides.ts` behind it) — provides `bootI18n` and `refreshLocaleOverrides`.
- `src/infrastructure/adapters/mailer.ts` — provides `registerTemplateDirectories`.
- `src/infrastructure/adapters/template-registry.ts` — a graph neighbor, not imported directly. The mailer import is the only visible template path.
- `src/app/process-boot.ts` and `scripts/ops/prepare-job.ts` — neighbors in the graph. The file says the web app and scheduled jobs boot this, but the content doesn't show which files call it.

## Notes
- Order matters: the overlay patches the resources `bootI18n` has just loaded, so the refresh must come last.
- `refreshLocaleOverrides` never rejects, and an empty overlay is a valid state. The result is awaited only to enforce ordering.
- Directories are passed in rather than discovered. Modules own their copy, so removing a module removes its strings. `infrastructure` sits below the modules and can't look for them itself.
- See `docs/reference/ops.md#scheduled-jobs` for the scheduled-job context.
