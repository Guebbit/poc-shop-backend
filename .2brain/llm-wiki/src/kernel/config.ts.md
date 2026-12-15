---
source: src/kernel/config.ts
source_sha256: 4e622076f1ad0130f8ed4af32aab77a2af0635d6535827a04321cad34f0bab42
context_sha256: a84ea2869466466a5d2d416b2db1d5d567a4fa2ca2dde449966c9d42ad375f16
generated_at: 2026-12-14T11:19:41.805329+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/config.ts

## Purpose
Defines the kernel-level configuration: the step-up (re-authentication) freshness windows that `requireFreshAuth` enforces, and the retry/retention policy for the transactional outbox. It lives in the kernel rather than a sign-in module because any module with a money or identity route mounts `requireFreshAuth`, and modules may not reach into a sibling's config.

## Key elements
- `reauthConfig`: a `defineConfig` block named `reauthentication` with two integer fields (min 0): `NODE_REAUTH_TIME_CRITICAL` and `NODE_REAUTH_TIME_SENSITIVE`. Defaults come from `stepUpWindowData` (`./step-up.generated`).
- `reauthWindowSeconds(tier)`: returns the allowed seconds since the caller last proved themselves. `tier` is a `StepUpTier`: `critical` (money, destructive) maps to the critical setting, and any other tier uses the sensitive setting (identity, sessions).
- `outboxConfig`: a `defineConfig` block named `outbox` with three integer fields (min 1): `NODE_OUTBOX_RETENTION_DAYS`, `NODE_OUTBOX_MAX_ATTEMPTS` and `NODE_OUTBOX_LEASE_SECONDS`. Defaults come from `outboxRuleData` (`./outbox.generated`).

## Relationships
- Built with `defineConfig` from `src/infrastructure/config/define.ts` and the `int` field helper from `src/infrastructure/config/fields.ts`.
- Imports the `StepUpTier` type from `src/kernel/permissions.ts`.
- `src/kernel/middlewares/authorizations.ts` is the likely consumer of `reauthWindowSeconds` for `requireFreshAuth`. `src/kernel/outbox.ts` is the likely consumer of `outboxConfig`. Neither link is visible in this file.
- `src/app/config.ts`, the account, api-keys, delivery, orders and users contract and integration tests, and `src/modules/zammad/services/handover.ts` are graph neighbors. This file doesn't show how they use it. The tests probably adjust or read the reauth settings.

## Notes
- `reauthWindowSeconds` reads the config on every call, so a guard built at router load still sees the live setting.
- The reauth fields allow `0` (always require a fresh sign-in). The outbox fields must be at least `1`.
- Defaults are not hardcoded here. They come from the generated data modules `./step-up.generated` and `./outbox.generated`, so change those sources rather than this file.
- The file's `@see` link points to `docs/operate/configuration.md#who-owns-what`.
