---
source: tests/unit/scripts/eslint/audit-action-names.test.ts
source_sha256: 0e55b94cc3d2445a3b9237b89fa90a5c904375ee025e26e8d000ba341927da52
context_sha256: d77041d204eb8b97ac1dd8cedd06475c56150f39d49f1f3541168f88612e0ec0
generated_at: 2026-12-19T12:48:36.795900+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/eslint/audit-action-names.test.ts

## Purpose
Checks the audit-vocabulary block of the ESLint flat config against the real config by running a real lint. `no-restricted-syntax` replaces rather than merges between config blocks. The block that adds the action-name selector must therefore also keep the double-cast and try/catch bans. Only an actual lint run shows that all three restrictions are still active.

## Key elements
- `ESLINT_BIN`: path to the `eslint` binary under the repo's installed dependencies, built from `REPO_ROOT`.
- `probeDir`: module-level folder for the current case's probe. It is unique per case and removed in `afterEach`.
- `lintAuditFile(source)`:
  - Creates `src/modules/__audit-names-probe-<uuid>/audit.ts` containing `source`.
  - Runs eslint with `--format json --no-warn-ignored` on that file, via `execFile` with `cwd` set to the repo root.
  - Ignores the non-zero exit code, because a finding is the expected outcome.
  - Parses stdout and resolves with the messages whose `ruleId` is `no-restricted-syntax`.
  - Rejects if the output can't be parsed.
- Test cases:
  - Accepts dotted lower snake_case names of 2 to 4 segments (`order.refunded`, `user.cart_item.removed`, `a.b.c.d`). It expects no messages.
  - Refuses each of `User.cart.removed`, `cartremoved`, `user.cart-item.removed`, `a.b.c.d.e` and `user.cart.`. It expects exactly one message per name.
  - Still refuses a double cast (`as unknown as string`) and a try/catch in the same file. It expects two messages.

## Relationships
- `tests/support/paths.ts`: supplies `REPO_ROOT` (imported as `@tests/paths`). It is used to locate the eslint binary, create the probe folder and run eslint from the repo root.

## Notes
- The probe must be named `audit.ts` inside `src/modules/<folder>/`, because the config block matches `src/modules/*/audit.ts` by name. The probe folder is therefore created inside the real source tree and deleted after each case.
- The folder name includes a random UUID, so cases don't collide.
- If a test is interrupted before cleanup, a `__audit-names-probe-*` folder may be left under `src/modules`.
