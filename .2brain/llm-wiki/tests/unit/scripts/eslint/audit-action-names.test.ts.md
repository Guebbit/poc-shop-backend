---
source: tests/unit/scripts/eslint/audit-action-names.test.ts
generated_at: 2026-12-14T16:44:00.531352+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/eslint/audit-action-names.test.ts

## Purpose
Verifies, against the real flat ESLint config, that the audit-vocabulary block of `eslint.config.ts` enforces the action-name format for `src/modules/*/audit.ts` files. It also checks that the same block still bans double casts and try/catch. `no-restricted-syntax` replaces rather than merges between config blocks, so only a live lint run can show that all three restrictions are active.

## Key elements
- `ESLINT_BIN` — path to the `eslint` binary under `node_modules/.bin`, built from `REPO_ROOT`.
- `probeDir` — module-level variable holding the current case's throwaway folder. Each case gets a unique folder, and `afterEach` removes it.
- `lintAuditFile(source)` — creates `src/modules/__audit-names-probe-<uuid>/audit.ts` with the given source. It runs eslint via `execFile` with `--format json --no-warn-ignored`, parses stdout, and resolves with the messages whose `ruleId` is `no-restricted-syntax`. A JSON parse failure rejects. The non-zero exit code on findings is deliberately ignored.
- Test cases:
  - Accepts dotted lower snake_case names of 2 to 4 segments (`order.refunded`, `user.cart_item.removed`, `a.b.c.d`) with no messages.
  - Refuses each of `User.cart.removed`, `cartremoved`, `user.cart-item.removed`, `a.b.c.d.e` and `user.cart.`, with exactly one message each (`it.each`).
  - Still refuses a double cast (`as unknown as string`) and a try/catch in the same file, giving two messages.

## Relationships
- `tests/support/paths.ts` — imported as `@tests/paths` for `REPO_ROOT`. It is used for the eslint binary, the probe folder, the eslint working directory and the relative probe path.

## Notes
- The probe folder is created inside the real `src/modules/` tree, because the config block matches by the `src/modules/*/audit.ts` path. It is removed after each case, but a crashed run could leave a `__audit-names-probe-*` folder behind.
- `probeDir` is shared module state, so the cases must not run concurrently within this file.
- The test assumes the `eslint` binary is installed locally.
