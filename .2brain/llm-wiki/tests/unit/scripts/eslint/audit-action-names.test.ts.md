---
source: tests/unit/scripts/eslint/audit-action-names.test.ts
generated_at: 2026-12-15T06:45:46.915823+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/eslint/audit-action-names.test.ts

## Purpose
Checks the audit-vocabulary block of `eslint.config.ts` against the real flat config. `no-restricted-syntax` replaces rather than merges between config blocks. The block that adds the action-name selector therefore also has to keep the double-cast and try/catch bans. Only a real lint run shows that all three restrictions are active.

## Key elements
- `ESLINT_BIN`: path to the `eslint` binary installed under `node_modules/.bin`, resolved from `REPO_ROOT`.
- `probeDir`: module-level variable holding the current case's throwaway folder. Each case gets a unique one, and `afterEach` removes it.
- `lintAuditFile(source)`:
  - Creates `src/modules/__audit-names-probe-<uuid>/audit.ts` containing `source`.
  - Runs `eslint --format json --no-warn-ignored` on that file with `execFile`, using the repo root as `cwd`.
  - Ignores the exit code, because a lint finding exits non-zero and that is the case under test.
  - Parses the JSON output and resolves with the messages whose `ruleId` is `no-restricted-syntax`.
  - Rejects if the output cannot be parsed.
- Test cases:
  - Accepts dotted lower snake_case names of 2 to 4 segments (`order.refunded`, `user.cart_item.removed`, `a.b.c.d`) with no messages.
  - Each of these produces exactly one message: `User.cart.removed`, `cartremoved`, `user.cart-item.removed`, `a.b.c.d.e`, `user.cart.`.
  - A double cast (`as unknown as string`) and a `try/catch` in the same file still produce exactly two messages.

## Relationships
- Imports `REPO_ROOT` from `@tests/paths` (`tests/support/paths.ts`). It uses it to locate the eslint binary, the probe folder and the `cwd` for the spawned process.

## Notes
- The probe must be named `audit.ts` inside a folder under `src/modules/`, because the config block matches `src/modules/*/audit.ts` by name.
- The probe folder is created inside the real source tree and deleted after each case. An interrupted run could leave a `__audit-names-probe-*` folder behind.
- The `probeDir` variable is shared state, so cases must not run concurrently within the file.
- The tests assert on message counts, not message text.
