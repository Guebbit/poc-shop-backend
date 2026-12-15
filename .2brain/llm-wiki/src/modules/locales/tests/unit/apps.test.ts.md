---
source: src/modules/locales/tests/unit/apps.test.ts
source_sha256: 6701aed5cc7d0f6d96dc58a81673ac8ee9bdef44a19c844fee43ca9f79c3701c
context_sha256: 7ba936df4d5e49e17e287d5ae92963ee5651179683c679cb556b4cd7cbbce98c
generated_at: 2026-12-14T12:56:46.609191+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/tests/unit/apps.test.ts

## Purpose
Unit tests for the locale app registry in `src/modules/locales/apps.ts`. They check that the registry is built from environment configuration, with the demo backend/frontend pair as the default. Readers are lazy, so each case sets the environment and then reads.

## Key elements
- `KEYS`: the three env variables that name the apps: `NODE_LOCALE_APP_BACKEND`, `NODE_LOCALE_APP_FRONTEND` and `NODE_LOCALE_APPS_EXTRA`.
- `withoutEnvironmentInThisFile(KEYS)`: called once at file level. It restores the environment after each case. The module header explains why: a leaked `NODE_LOCALE_APPS_EXTRA` could make an unrelated contract test accept an app nobody configured.
- Test cases in `describe('the app registry')`:
  - **Defaults:** `listApps()` returns `demo-be` (label "API", backend) and then `demo-fe` (label "Frontend", frontend). `backendApp()` and `frontendApp()` return those ids.
  - **Environment ids:** setting `NODE_LOCALE_APP_BACKEND` and `NODE_LOCALE_APP_FRONTEND` changes the listed ids to `app-api` and `app-web`.
  - **Extra frontends:** `NODE_LOCALE_APPS_EXTRA` is a comma-separated list of `id=Label` or bare `id` entries.
    - Whitespace is trimmed and empty entries are skipped.
    - A bare id uses itself as its label.
    - An entry that repeats an existing id (`demo-fe=Again`) is dropped.
  - **Classification:** `frontendAppIds()` returns `['demo-fe', 'mobile']`. `isFrontendApp` is true for `mobile` and false for the backend. `isKnownApp` is true for `demo-be` and false for an unknown id.

## Relationships
- Imports `listApps`, `backendApp`, `frontendApp`, `frontendAppIds`, `isFrontendApp` and `isKnownApp` from `src/modules/locales/apps.ts`, which is the module under test.
- Imports `setEnvironment` and `withoutEnvironmentInThisFile` from `tests/support/environment.ts`, via the `@tests/environment` alias. They set the env variables and restore them between cases.

## Notes
- Extra apps are always `frontend` kind. Listing order is backend, then the frontend, then extras in the order given.
- The "environment ids" case calls `setEnvironment` twice, once per variable, instead of once with both.
