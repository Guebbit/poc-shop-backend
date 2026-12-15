---
source: tests/unit/infrastructure/http/frontend-link.test.ts
source_sha256: 0a73b531c11a678c3314c0ef529cb2e4241c04c0a3d1582b6492e1a60b4c695b
context_sha256: 716dd70db652336cadba2113d62c9f6bad468914507495520a2e9c35e6367187
generated_at: 2026-12-14T16:20:09.711030+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/frontend-link.test.ts

## Purpose
Unit tests for `src/infrastructure/http/frontend-link.ts`, which turns a link template plus parameters into a URL into the paired frontend. The tests cover only what infrastructure itself owns: the origin, the locale segment, and placeholder substitution. Which link kinds exist, and their env vars and default templates, belong to the `account` and `orders` modules.

## Key elements
- `useEnvironment(overrides)`: helper that calls `setEnvironment` and then `resetSupportedLocales()`, so overrides don't leave a stale cached locale list.
- `afterEach(resetSupportedLocales)`: clears the locale cache after every case, because env overrides are reverted automatically but the cache they primed is not.
- `TOKEN`: fixed token constant used to build links.
- `frontendLink — placeholder substitution`: checks that named placeholders are filled and URL-encoded. It also covers multiple placeholders, templates with none, values that would change the path shape (`order 1/2` → `order%201%2F2`), and params the template never uses.
- `frontendLink — the locale segment`:
  - The locale comes first, right after the origin.
  - A regional tag such as `it-CH` opens in its served base language (`/it/`).
  - An unserved locale (`kl`) goes to the fallback locale, not the default, so the link doesn't 404.
- `frontendLink — a token in the fragment`: the encoded token stays in the `#` hash. The path and query stay clean, so a server never sees the token.
- `frontendLink — the origin`: uses `http://localhost:8080` when `NODE_FRONTEND_URL` is unset, and the configured value when it is set.
- `ownLinkRows`: returns the requested rows from the requested section (`links`, `staffPages`) using `linkTemplate`. It throws, with the row name in the message, when a row nobody declares is asked for.

## Relationships
- Tests `frontendLink`, `linkTemplate` and `ownLinkRows` from `src/infrastructure/http/frontend-link.ts`.
- The `ownLinkRows` tests read the `links` and `staffPages` sections, whose rows are the shared rules in `src/infrastructure/config/shared-rules/frontend-links.ts`. The expected values are `verify-email/confirm#token={token}` and `tasks/{id}`.
- Imports `resetSupportedLocales` from `@infrastructure/i18n` (`src/infrastructure/i18n/index.ts`). The locale-segment tests depend on the supported/default/fallback locale configuration it manages. The catalog in `src/infrastructure/i18n/catalog.ts` is not imported directly.
- Imports `setEnvironment` from `@tests/environment` (`tests/support/environment.ts`) to override `NODE_SUPPORTED_LOCALES`, `NODE_DEFAULT_LOCALE`, `NODE_FALLBACK_LOCALE` and `NODE_FRONTEND_URL`.

## Notes
- Any test that changes locale env vars must use `useEnvironment`, not `setEnvironment` directly, or the cached locale list can leak into later cases.
- The expected URLs hard-code the default origin `http://localhost:8080`, so these tests assume `NODE_FRONTEND_URL` is unset in the base test environment.
