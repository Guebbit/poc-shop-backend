---
source: tests/unit/infrastructure/i18n/context.test.ts
source_sha256: 5cf034b56c0e5f4fcc798b59b32da0fe0dca7ef3311fa1b21b9497dd516fca19
context_sha256: 0b5d3677033c4cef88ff76070a9dad3b8f44e7682e5dfe365a1247bc76b93bc3
generated_at: 2026-12-14T16:26:30.286438+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/i18n/context.test.ts

## Purpose
Unit tests for the request-scoped translation function `t` and the `AsyncLocalStorage` that backs it. They check that `t` uses the scope's locale inside a scope and falls back to the global instance outside one. They also check that concurrent scopes don't leak into each other, which is the bug this code exists to prevent (one request answered in another's language) and which only shows up under deliberate interleaving.

## Key elements
- **`describe('the ambient t')`**: the only suite. It has five cases:
  - **Inside a scope**: `runWithLocale('it', ...)` makes `t('users.not-found')` return the Italian string. `getCurrentLocale()` and `getLocaleContext()?.locale` both report `'it'`.
  - **Outside a scope**: `getLocaleContext()` is asserted with `toBeUndefined()` and `t` returns the English string from the global instance. This keeps jobs, workers and scripts working.
  - **Across awaits**: the scope survives `await Promise.resolve()` and a `setImmediate` hop.
  - **Overlapping scopes**: two `runWithLocale` calls (`'it'` and `'en'`) run under `Promise.all`, with different numbers of `setImmediate` hops so they interleave. Each must resolve to its own language.
  - **`createLocaleContext('it')`**: binding a context must not change `getCurrentLocale()` globally.
- Expected values come from the users module's English and Italian locale JSON files (imported via the `@modules/users/locales` alias), using the key `users.not-found`, rather than hardcoded strings.

## Relationships
- Imports `createLocaleContext`, `getCurrentLocale`, `getLocaleContext`, `runWithLocale` and `t` from the `@infrastructure/i18n` barrel (`src/infrastructure/i18n/index.ts`). The AsyncLocalStorage logic itself lives in `src/infrastructure/i18n/context.ts`, which is therefore tested through the barrel and not imported directly.

## Notes
- The tests use `setImmediate` for async hops instead of timers. It crosses the same async boundary without guessing how long a loaded machine needs, so the tests stay deterministic.
- The outside-scope test assumes the global language is English by default and that no scope is active. A leaked scope from another test would break it.
