---
source: src/modules/account/tests/unit/cookie-redaction.test.ts
source_sha256: 7e4505e733785ee30a45811454d83e5250b35ddf583f0fdc108dfc746a8b9a62
context_sha256: d7762dbd6bbf8f62f813f3ec9baa0597b3773da5b811b36632daa4be31f4face
generated_at: 2026-12-14T11:57:41.015287+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/unit/cookie-redaction.test.ts

## Purpose
A unit test that checks every cookie the account module declares as `secret` in its own `cookies.yaml` is scrubbed from log output. It guards against a secret cookie being added without the logger's redaction picking it up. The shared case file only covers the session cookie, so this test covers the account module's own cookies.

## Key elements
- `CookieRow` (interface): the part of a `cookies.yaml` row the test reads, `name` (wire name) and `secret` (whether the log scrubber hides the value).
- `ownRows`: the `cookies` map parsed with `yaml` from the module's `cookies.yaml`. The test reads it from two directories above the test's `__dirname`, with `readFileSync`.
- `secrets`: the `[id, row]` entries of `ownRows` where `secret` is true.
- Test "has secret rows to check, and the joined inventory carries each of them":
  - Asserts there is at least one secret row.
  - Asserts that for every row in `ownRows`, `cookieData[id].name` equals the row's `name`. `cookieData` is imported from `@infrastructure/http/cookies.generated`.
- Parameterized test `%s (%s) is redacted`, run once per secret row:
  - Calls `redactSensitiveFields({ [name]: 'a-secret-value' })`.
  - Asserts the value under that name is no longer `'a-secret-value'`.

## Relationships
- `src/infrastructure/adapters/logger.ts`: provides `redactSensitiveFields`, the function under test. The test passes it an object keyed by each secret cookie's wire name.

## Notes
- The redaction test only checks that the value changed. It doesn't check the replacement text.
- The first test guards against vacuous passes. If `cookies.yaml` had no secret rows, the `it.each` block would have nothing to run, so the test fails when `secrets` is empty.
