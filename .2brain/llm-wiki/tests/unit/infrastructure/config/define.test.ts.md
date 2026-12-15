---
source: tests/unit/infrastructure/config/define.test.ts
source_sha256: 8383b50d5c5b7355945cf88660bdb544731885f55f73e7ce42ba6ad343f05ff7
context_sha256: 7fdc5230a0f84924bcc3a66f1402f075d6a38934f8e31899fe26299d1b47a5d3
generated_at: 2026-12-14T16:18:52.216449+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/config/define.test.ts

## Purpose
Unit tests for `src/infrastructure/config/define.ts`: the slice accessor created by `defineConfig`, the `isRelaxedIn` helper, and the `assertConfigIn` boot gate. The gate's contract is the subject. It reports every mistake in one message, applies shape rules everywhere, applies presence rules only outside developer machines, and never echoes a credential.

## Key elements
- **`slice`**: a fixture built with `defineConfig` that has one field of each rule kind. `NODE_SAMPLE_LIMIT` is an `int` (default 10, min 1). `NODE_SAMPLE_ON` is a `flag` (default true). `NODE_SAMPLE_KEY` is a production-only `secret` with a placeholder. `NODE_SAMPLE_HOST` is a required `text`. It also has a `check` that rejects an on-flag with a limit above 100.
- **`GOOD`**: a production-shaped environment that satisfies `slice`.
- **`isRelaxedIn`**: a table test. `development` and `test` are relaxed. `production`, `staging` and an undefined `NODE_ENV` are not.
- **Accessor tests**:
  - Returns typed values with defaults filled in.
  - Picks up an override on the next call.
  - Ignores later writes to `process.env`, because the environment is read once.
  - Returns the same frozen object while nothing changes.
  - Throws a `ConfigError` that names the variable and the offending value.
  - Never echoes the value of a `sensitive` field.
- **`readIn`**: parses the environment it is handed rather than the store. It returns `undefined` for a misfit value instead of throwing.
- **`assertConfigIn` tests**:
  - Passes a good deployment.
  - Lists all problems in one message, grouped as "invalid values" and "missing, too short, or still set to their .env-example placeholder". This is asserted with an exact regex.
  - Runs the slice `check` on parsed values, and skips it when a value is already invalid.
  - Makes production-only rules apply everywhere except `development` and `test`.
  - Applies a plain presence rule in `development` but not in `test`.
  - Still refuses a wrongly-shaped value under `test`.
  - Checks a key ring (comma-separated) member by member.
  - Honors `skipWhen`, which lets a presence rule be skipped depending on another variable. The placeholder is ignored when the rule is skipped.
  - Enforces `minBytes` on decoded keys (see Notes).
  - Reports `slice.slice.fields` in declaration order.

## Relationships
- Imports `ConfigError`, `assertConfigIn`, `defineConfig` and `isRelaxedIn` from `src/infrastructure/config/define.ts`, which is the code under test.
- Uses the field builders `int`, `flag`, `secret` and `text` from `src/infrastructure/config/fields.ts` to declare slice shapes.
- Uses `resetEnvironment`, `setEnvironment` and `setProcessEnvironment` from `tests/support/environment.ts` (imported as `@tests/environment`). `afterEach` calls `resetEnvironment` in the accessor and `readIn` suites.

## Notes
- `setEnvironment` is expected to affect the next accessor call. `setProcessEnvironment` writes to `process.env` directly and is expected to have no effect after the first read.
- `assertConfigIn` takes an explicit environment object, so those tests don't touch the shared store.
- The `minBytes` tests show how a key is judged:
  - Hex, base64 and base64url are accepted, and ring entries may carry a version prefix such as `v2:`.
  - Strings long enough in characters but short in decoded bytes are refused. For example, 40 hex characters are only 20 bytes.
  - Strings that are neither hex nor base64 are refused however long, because lenient base64 decoding would skip bad characters.
  - One weak entry anywhere in a ring refuses the whole value.
