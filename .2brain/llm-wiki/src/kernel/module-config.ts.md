---
source: src/kernel/module-config.ts
source_sha256: 7e4ce0b66e14409b8b48616d97ee50fbb23e86378c0eb123eb7c35fa8dd6ba04
context_sha256: ff4168e301d45e67873879854486a6a5649fd04c80abee4644c747a22e2fa45f
generated_at: 2026-12-14T11:20:41.285661+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/module-config.ts

## Purpose
The boot-time configuration gate. It collects every configuration "slice" the application needs (from enabled modules plus caller-supplied app-level slices) and validates them in one pass. A misconfigured deployment then reports all its problems at once instead of one per restart. It exists so the kernel can aggregate configuration without naming any adapter.

## Key elements
- `configSlicesOf(appModule)` returns one module's slices. These are its declared `appModule.config` slices, plus a generated rate-limit slice when `appModule.rateLimits` is non-empty. That slice is built with `rateLimitBudgetConfig` and named `<module name>-rate-limits`.
- `moduleConfigSlices(appModules)` flattens `configSlicesOf` across a list of modules, in module order.
- `assertModuleConfig(appModules, appSlices)` is the entry point. It passes `appSlices` followed by the module slices to `assertConfig`. It throws a single `ConfigError` listing every problem.

## Relationships
- `src/kernel/registry.ts`: supplies the `AppModule` type. This file reads its `config`, `rateLimits` and `name` fields.
- `src/infrastructure/config/define.ts`: supplies `assertConfig` and the `ConfigSlice` type. The actual validation happens there.
- `src/infrastructure/http/config.ts`: supplies `rateLimitBudgetConfig`, which turns a module's declared rate limits into a slice.
- `src/app/config.ts`: the caller that supplies `appSlices`, meaning config that belongs to no module and isn't the kernel's concern.
- Tests: `tests/unit/kernel/module-config.test.ts` covers this file directly. Several module tests (invoicing, orders, payments, products, shop, site, webhooks), `tests/unit/app/config.test.ts` and `tests/unit/scripts/setup/first-run.test.ts` are also neighbors in the graph.

## Notes
- Presence and cross-field rules are skipped under `NODE_ENV=test`. Shape rules still run.
- The demo profile gets no exemption. It must set every variable a slice requires, as listed in `REQUIRED_DEFAULTS` in `scenarios/run-server.ts`.
- Rate-limit slices are derived from data the module already declares. Removing the module therefore removes its gate too.
- Slice order is `appSlices` first, then module slices in module order.
- Further background is in `docs/operate/configuration.md#two-kinds-of-rule`.
