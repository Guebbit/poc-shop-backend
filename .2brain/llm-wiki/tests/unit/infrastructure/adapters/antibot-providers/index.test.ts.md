---
source: tests/unit/infrastructure/adapters/antibot-providers/index.test.ts
source_sha256: 35467e13ad7530fe70b3c556008b5205f0f2dbb48d7e15d9d1971aefa4af400d
context_sha256: 1fe3c56e8b811593d66e11e77d4b927a3e6ccc16ac4d2ff5d7e8db810b91dd8e
generated_at: 2026-12-14T16:11:48.768592+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/antibot-providers/index.test.ts

## Purpose
Unit tests for the selection rules of the antibot (human-challenge) provider port. They verify that the `none` provider is the default, that a configured name selects the matching implementation, and that an unknown name throws instead of silently falling back, so a deployment typo cannot quietly disable the challenge rung.

## Key elements
- `describe('resolveHumanChallengeProvider')` has three cases:
  - **Default:** with `NODE_ANTIBOT_PROVIDER` unset, the resolved provider's `name` is `'none'` and `isHumanChallengeEnabled()` is `false`.
  - **Named provider:** with `NODE_ANTIBOT_PROVIDER='turnstile'`, the provider's `name` is `'turnstile'` and `isHumanChallengeEnabled()` is `true`.
  - **Unknown name:** with `NODE_ANTIBOT_PROVIDER='recaptcha'`, resolving throws an error containing `Unknown NODE_ANTIBOT_PROVIDER`.
- `describe('the `none` provider')` has one case. With the variable unset, `publicParameters('/antibot/challenge')` returns `{}` and `verify('anything')` resolves to `'ok'`. In other words it passes every caller and publishes nothing to render.

## Relationships
- Imports `resolveHumanChallengeProvider` and `isHumanChallengeEnabled` from `@infrastructure/adapters/antibot-providers`, which resolves to `src/infrastructure/adapters/antibot-providers/index.ts`. That module is the code under test.
- Uses `setEnvironment` from `@tests/environment` (the `tests/support/environment.ts` helper) to set or unset `NODE_ANTIBOT_PROVIDER` for each case.

## Notes
- Each case calls `setEnvironment` before resolving. The file does no restore of its own, and a doc comment above the first `describe` says the environment is saved so each case's provider is restored for other suites. That restoration is presumably handled by the `setEnvironment` helper or shared test setup, which this file doesn't show.
- The `turnstile` and `recaptcha` strings are only used as a known implementation name and an unrecognised name, respectively.
