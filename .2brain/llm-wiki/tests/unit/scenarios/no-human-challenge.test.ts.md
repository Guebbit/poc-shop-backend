---
source: tests/unit/scenarios/no-human-challenge.test.ts
source_sha256: 565e0a52d666bafa766d345a11f8d50b7aaab0f0d7cea2f61fd9cb818bac5ec7
context_sha256: 0eefe4780271a6055b871d7352f9b5948bcb0fc7108adade779dce899495cde1
generated_at: 2026-12-14T16:35:18.997239+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/no-human-challenge.test.ts

## Purpose
Unit tests for `withoutHumanChallenge`, the scenario-build helper that runs work with the human-challenge (antibot) provider switched off and leaves the process environment as it found it. The tests assert against the real gate, `isHumanChallengeEnabled()`, rather than the raw env variable. What matters is that the provider the app would answer with is `none` during the build and `altcha` again afterwards.

## Key elements
- `beforeEach` — sets `NODE_ANTIBOT_PROVIDER` to `altcha` and `NODE_ANTIBOT_ALTCHA_SECRET` to a test signing secret via `setEnvironment`, so the gate starts enabled.
- `turns the gate off for the work, and back on after it` — the gate is `true` before, `false` inside the callback, and `true` again after.
- `resolves to what the work resolved to` — the helper passes through the callback's resolved value (`'built'`).
- `restores the provider when the work fails, and lets the failure through` — a rejected callback propagates its error, and `NODE_ANTIBOT_PROVIDER` is back to `altcha`.
- `leaves an unset provider unset, not the string "undefined"` — when the provider starts as `undefined`, the key is absent from `currentEnvironment()` after the call, not set to the string `"undefined"`.

## Relationships
- `scenarios/support/no-human-challenge.ts` — the module under test (`withoutHumanChallenge`).
- `src/infrastructure/adapters/antibot-providers/index.ts` — provides `isHumanChallengeEnabled`, used to observe the effective provider state.
- `src/infrastructure/config/store.ts` — provides `currentEnvironment()`, used to inspect the restored env values and key presence.
- `tests/support/environment.ts` — provides `setEnvironment`, used to set up and reset the env in the tests (imported as `@tests/environment`).

## Notes
- The "unset" test checks key absence with the `in` operator, so a restore that wrote `undefined` or `"undefined"` would be caught.
