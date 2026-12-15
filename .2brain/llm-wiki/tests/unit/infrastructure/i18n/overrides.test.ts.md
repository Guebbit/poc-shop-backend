---
source: tests/unit/infrastructure/i18n/overrides.test.ts
source_sha256: 4502b1a9cb0bc5fd47a8356908d57828af1581a8777d81965e01d8a5601cf3c3
context_sha256: 5cee89e49fadd2f8a19f9b2ea54e8e2429c00d940f1962bf4b36297b163651ed
generated_at: 2026-12-14T16:26:49.772499+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/i18n/overrides.test.ts

## Purpose
Jest unit tests for the locale override overlay in `@infrastructure/i18n`. They check that database-backed overrides sit on top of the deployed JSON locale files without ever making the files unreachable, that deleted overrides stop answering, and that the periodic refresh timer behaves correctly.

## Key elements
- **`overlayOf(overrides, activeTags, inactiveTags)`**: helper that builds a `LocaleOverlay` provider answer. Every argument defaults to empty.
- **`describe('locale overrides')`**: runs `refreshLocaleOverrides()` against fake providers and covers these cases:
  - With no provider, `t()` returns the deployed English translation text.
  - A stored override wins over the file.
  - Sibling keys survive an override of one leaf (deep merge).
  - A deleted override is dropped on the next refresh.
  - A rejecting provider leaves the last good overlay in place, and the refresh still resolves to `undefined`.
  - An override for a language with no deployed dictionary (`pt`) is ignored.
  - An override for `it` does not change `en`.
- **`describe('the override refresh interval')`**: uses fake timers and covers these cases:
  - `getOverrideRefreshMs()` reads `NODE_LOCALE_OVERRIDE_REFRESH_MS` and defaults to 60,000 ms when it is unset.
  - It throws for `0`, `-1` and non-numeric values.
  - The provider is called once per period.
  - Calling `startLocaleOverrideRefresh()` repeatedly still runs a single timer.
  - Stopping works, and the timer can be restarted afterwards.
  - Stopping a timer that was never started does not throw.
- **`describe('isLocaleOverrideAvailable')`**: false until a provider is registered, then true.

## Relationships
- Imports everything under test from `@infrastructure/i18n`. That is the `src/infrastructure/i18n/index.ts` barrel, which re-exports `overrides.ts` (provider registration, refresh, reset, timer, `LocaleOverlay`) and the catalog helpers (`listSupportedLocales`, `loadLocaleResources`). `t` is also imported from here.
- Uses `setEnvironment` from `@tests/environment` (`tests/support/environment.ts`) to set `NODE_LOCALE_OVERRIDE_REFRESH_MS`.

## Notes
- `i18next` is re-initialised in each `beforeEach`, because `addResourceBundle` mutates global state and a leaked override would make test results depend on order. Each `afterEach` clears the provider and calls `resetLocaleOverrides()`.
- The refresh interval is the staleness window between workers, since there is no broadcast. The test comments say a timer that never fires would leave edits visible only on the worker that handled the write.
- The design choice tested is that stale copy is better than reverting to the files when the provider fails, for example when Mongo is down.
- An invalid refresh period is refused with an error that names the env var. It is neither used literally nor silently replaced with the default.
