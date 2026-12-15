---
source: src/modules/zammad/tests/unit/config.test.ts
source_sha256: ad04312ca317779ea881f19473525387c29f1028f1af342355c1d42dab6c85a0
context_sha256: 6c2c4e97e12585acc5773207d1bb7295bea21556d01a9e60fb060e660ca09e31
generated_at: 2026-12-14T15:14:41.190929+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/tests/unit/config.test.ts

## Purpose
Unit tests for the Zammad module's settings boot check. They verify that the integration is inert when no URL is configured, that a URL requires the API token and group, that the URL must be valid, and that the defaults and normalisation are correct.

## Key elements
- `problems(environment)`: helper that calls `zammadConfig.slice.inspect(environment).checks` and returns the list of reported problems for a given environment object.
- Test "is inert with no URL": `problems({})` is empty. With `NODE_ZAMMAD_URL` unset, `zammadEnabled()` is `false` and `zammadSettings()` is `undefined`.
- Test "wants the token and the group beside a URL": with only `NODE_ZAMMAD_URL` set, the checks are `NODE_ZAMMAD_API_TOKEN is required when NODE_ZAMMAD_URL is set` and `NODE_ZAMMAD_GROUP is required when NODE_ZAMMAD_URL is set`.
- Test "refuses a URL that is not one": `NODE_ZAMMAD_URL: 'zammad'`, even with token and group, yields `['NODE_ZAMMAD_URL is not a URL']`.
- Test "accepts a complete set": a complete environment produces no problems. After `setEnvironment(complete)`, `zammadSettings()` returns `{ url, token, group }` with the trailing slash dropped from the URL (`http://zammad:3000/` becomes `http://zammad:3000`).
- Test "keeps tickets 730 days by default": `zammadConfig().NODE_ZAMMAD_RETENTION_DAYS` is `730`.

## Relationships
- `src/modules/zammad/config.ts`: the module under test. The file imports `zammadConfig`, `zammadEnabled` and `zammadSettings` from it.
- `tests/support/environment.ts`: supplies `setEnvironment`, imported through the `@tests/environment` alias. The tests use it to set or unset environment variables such as `NODE_ZAMMAD_URL` before reading the settings.

## Notes
- The validation tests pass a plain object to `inspect()`, so they don't touch the real environment. Only the `zammadEnabled`, `zammadSettings` and default-retention tests read the environment that `setEnvironment` sets.
- The file doesn't show whether `setEnvironment` state is reset between tests.
