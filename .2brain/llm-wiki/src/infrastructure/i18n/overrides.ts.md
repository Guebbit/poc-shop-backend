---
source: src/infrastructure/i18n/overrides.ts
source_sha256: 8c093845d38775d5e07dce9d3bca5fa9db28c4b0a9225f1024778ee63c89a43d
context_sha256: 0ce7a82ac2598ac714902c9451e73e94ff53547be9a8967a58299505612c0288
generated_at: 2026-12-19T11:03:18.927309+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/i18n/overrides.ts

## Purpose
Implements the database overlay for i18n. Admin-edited copy is layered on top of the deployed dictionaries from `./catalog`. The same refresh also records which registered languages are switched on or off in `./served`. Nothing here is awaited on the request path. Each refresh restores the file baseline before re-applying overrides, and only a language with a deployed dictionary file can be overridden. One refresh fills both the copy and the served-language list, so they never come from two different reads.

## Key elements
- `LocaleOverlay` — the result of one provider read:
  - `overrides`: nested override trees keyed by locale.
  - `activeTags`: tags of registered languages that are on.
  - `inactiveTags`: tags of registered languages that are off.
- `LocaleOverrideProvider` — `() => Promise<LocaleOverlay>`. If it rejects, the last good overlay stays in place.
- `registerLocaleOverrideProvider(provider?)` — sets or clears the provider. Having none is the valid default.
- `isLocaleOverrideAvailable()` — returns whether a provider is registered.
- `refreshLocaleOverrides()` — calls the provider and applies the result. It never rejects: failures are logged with `logger.warn` and the last set is kept. It resolves immediately when no provider is registered.
- `resetLocaleOverrides()` — restores every supported language to its deployed files and calls `resetServedLanguages()`. It is meant for shutdown and tests.
- `getOverrideRefreshMs()` — reads `NODE_LOCALE_OVERRIDE_REFRESH_MS` from `localeConfig()`.
- `startLocaleOverrideRefresh()` / `stopLocaleOverrideRefresh()` — start and stop an `unref`'d `setInterval` that calls `refreshLocaleOverrides`. Starting is idempotent.
- Internal helpers:
  - `restoreFileBaseline` re-adds `readLocaleDictionary(locale)` for every locale from `listSupportedLocales()`.
  - `applyLocaleOverrides` restores the baseline, then merges each override into the `translation` namespace with `i18next.addResourceBundle(..., deep=true, overwrite=true)`.
  - `applyLocaleOverlay` calls `applyLocaleOverrides`, then `setServedLanguages(activeTags, inactiveTags)`.

## Relationships
- `./catalog` supplies `listSupportedLocales` and `readLocaleDictionary`, the deployed-file baseline.
- `./served` receives the on/off language tags through `setServedLanguages` and `resetServedLanguages`.
- `./config` supplies `localeConfig()` for the refresh interval.
- `@infrastructure/adapters/logger` is used for warnings.
- The `i18next` singleton is mutated directly. Its resource bundle is per process.
- The provider is registered from outside this file by the composition root. `src/modules/locales/services/overlay.ts` and `src/modules/locales/module.ts` are the likely source of the provider and are the likely callers. The overlay's nested shape exists because only the translation module expands dotted keys.
- `src/app/process-boot.ts`, `src/app/boot-rendering.ts` and `src/infrastructure/runtime/server-lifecycle.ts` are neighbors that probably drive the boot and shutdown calls (start, refresh, stop, reset). This file does not import them.
- `docs/understand/i18n.md#database-overrides` documents the design.

## Notes
- A failed refresh keeps the last good overlay. It does not revert to the file baseline. Only `resetLocaleOverrides` does that.
- Every supported language is restored on each refresh, so deleting a language's last override reverts it. This is done synchronously, so nothing sees a language briefly back on its baseline.
- Overrides for locales with no deployed dictionary file are skipped, and a single warning lists them.
- The refresh deliberately does not use `withLease`. The i18next bundle is per process, so every process must apply the update itself. A lease would leave the other processes stale. The staleness window is the refresh interval. Pushing updates through a domain event would be the real fix, but the repo has no such primitive today.
- The timer is `unref`'d, so it never keeps the process alive.
- `// Stryker disable/restore all` comments wrap the logging calls to exclude them from mutation testing.
