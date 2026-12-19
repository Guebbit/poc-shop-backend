---
source: src/kernel/module-config.ts
source_sha256: 7e4ce0b66e14409b8b48616d97ee50fbb23e86378c0eb123eb7c35fa8dd6ba04
context_sha256: b5244f0c34a9fec2f367d66453597eb23eb97c65a0b899d852385f82bef0a822
generated_at: 2026-12-19T11:07:46.639263+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/module-config.ts

## Purpose
The boot-time configuration gate. It collects every config slice the application needs, from enabled modules and from the caller, and validates them in a single pass. A misconfigured deployment therefore reports every problem at once instead of one per restart. Slices that belong to no module, and that the kernel must not name because it must never name an adapter, are passed in by the caller as `appSlices`.

## Key elements
- `configSlicesOf(appModule)`: returns one module's slices in declaration order. These are its declared `config` slices, plus one generated rate-limit slice (named `<module name>-rate-limits`) when the module declares `rateLimits`.
- `moduleConfigSlices(appModules)`: flattens `configSlicesOf` across a module list, in module order.
- `assertModuleConfig(appModules, appSlices)`: runs `assertConfig` over `appSlices` followed by all module slices. It throws a single `ConfigError` that lists every problem.

## Relationships
- `src/kernel/registry.ts`: provides the `AppModule` type. This file reads its `config`, `rateLimits` and `name` fields.
- `src/infrastructure/config/define.ts`: provides `assertConfig` and the `ConfigSlice` type. `assertModuleConfig` delegates validation to it.
- `src/infrastructure/http/config.ts`: provides `rateLimitBudgetConfig`, which builds the rate-limit slice for a module.
- `src/app/config.ts`: the caller that supplies `appSlices`.
- Tests: `tests/unit/kernel/module-config.test.ts` covers this file directly. The module-level config and module tests, `tests/unit/app/config.test.ts` and `tests/unit/scripts/setup/first-run.test.ts` are also linked as neighbors.

## Notes
- Under `NODE_ENV=test`, presence and cross-field rules are skipped, but shape rules still apply.
- The demo profile has no exemption. It has to set every variable a slice asks for (see `REQUIRED_DEFAULTS` in `scenarios/run-server.ts`).
- Rate-limit slices are generated from data the module already declares, so removing a module also removes its gate.
- Further background is in `docs/operate/configuration.md#two-kinds-of-rule`.
