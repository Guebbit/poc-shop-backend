---
source: src/infrastructure/i18n/overrides.ts
source_sha256: 8c093845d38775d5e07dce9d3bca5fa9db28c4b0a9225f1024778ee63c89a43d
context_sha256: 5aa9f9d21c82ab36f9f6b9ed4b2eb681a7edb4e47e5b7a63013f138423ddcf4e
generated_at: 2026-12-14T11:07:29.922748+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/i18n/overrides.ts

## Purpose
Implements the database overlay for i18n: admin-edited copy layered on top of the deployed dictionaries in `./catalog`, plus which registered languages are switched on or off (via `./served`). A single refresh fills both, so the copy and the served-language list never come from two different reads. Nothing here is awaited on the request path.

## Key elements
- `LocaleOverlay` — result of one refresh: `overrides` (already-nested trees keyed by locale), `activeTags`, `inactiveTags`.
- `LocaleOverrideProvider` — `() => Promise<LocaleOverlay>`; a rejection leaves the last good overlay in place.
- `registerLocaleOverrideProvider(provider?)` — sets (or clears) the provider. Unregistered is the default and valid state; callers get only the deployed files.
- `isLocaleOverrideAvailable()` — whether a provider is registered.
- `refreshLocaleOverrides()` — pulls the overlay and applies it. Never rejects; failures are logged as warnings and the last set is kept. Resolves immediately without a provider.
- `resetLocaleOverrides()` — restores every supported language to its file baseline and resets served languages. Meant for shutdown and tests, not for failed refreshes.
- `getOverrideRefreshMs()` — reads `NODE_LOCALE_OVERRIDE_REFRESH_MS` from `localeConfig()`.
- `startLocaleOverrideRefresh()` / `stopLocaleOverrideRefresh()` — start or stop the interval timer. Start is idempotent and the timer is `unref`'d.
- Internal: `restoreFileBaseline`, `applyLocaleOverrides`, `applyLocaleOverlay`.

## Relationships
- `src/infrastructure/i18n/catalog.ts` supplies `listSupportedLocales` and `readLocaleDictionary`, which define the file baseline and which locales may be overridden.
- `src/infrastructure/i18n/served.ts` provides `setServedLanguages` and `resetServedLanguages`, which record which registered languages are on or off.
- `src/infrastructure/i18n/config.ts` supplies `localeConfig()` for the refresh interval.
- `src/infrastructure/adapters/logger.ts` is used for warnings (skipped locales, failed refresh).
- Writes into the shared `i18next` instance via `addResourceBundle`.
- The provider is registered from outside, by the composition root. The locales module (`src/modules/locales/services/overlay.ts`) is the likely supplier of the nested overlay, which the code attributes to the "translation module". The boot and shutdown files (`src/app/process-boot.ts`, `src/infrastructure/runtime/server-lifecycle.ts`) and `src/infrastructure/i18n/index.ts` are likely consumers of the start, stop and refresh functions. Check those files to confirm.

## Notes
- Each refresh first restores the file baseline for every supported locale, then merges overrides with `deep` and `overwrite` both true. Deleting a language's last override therefore reverts it. The restore is synchronous so nothing observes a half-reverted state.
- Overrides for locales with no deployed dictionary file are skipped, with a warning.
- Overrides arrive already nested. Only the translation module expands dotted keys safely (it refuses `__proto__` and rejects ambiguous string/group keys), so this layer must not redo it.
- The refresh timer is deliberately not behind `withLease`. i18next's resource bundle is per-process, so every process must apply the update itself. Leasing would leave the other copies stale.
- Staleness between workers is bounded by the refresh interval. The code comment mentions a 60s window and suggests a domain-event broadcast as the real fix if that stops being acceptable.
