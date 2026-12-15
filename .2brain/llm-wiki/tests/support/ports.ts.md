---
source: tests/support/ports.ts
generated_at: 2026-12-14T16:03:18.052903+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/ports.ts

## Purpose

Test helpers for observing the observability ports (`emitAuditEvent`, `emitAnalyticsEvent`) from Jest tests. `jest.spyOn` on a namespace import fails under `@swc/jest` and in Stryker's sandbox, because CommonJS namespace exports are non-configurable getters (`TypeError: Cannot redefine property`). The file therefore replaces the whole module with a mock and hands out the mocked function.

## Key elements

- **`observePort(port)`**: takes a function from a `jest.mock`-replaced module and calls `mockClear()` on it. It returns the function typed as `jest.MockedFunction<T>`. Clearing on hand-out mimics `spyOn`, which records only from that line onward, so `not.toHaveBeenCalledWith` assertions aren't polluted by earlier emits. It throws a `TypeError` if the argument has no `mockClear`, meaning it is a real function. (The JSDoc says `@throws {Error}`, but the code throws `TypeError`.)
- **`auditPortMock()`**: the factory for the module replacement of `@infrastructure/observability/audit`. It returns:
  - the module's real exports, with `__esModule: true`;
  - `emitAuditEvent` replaced by a plain `jest.fn()`;
  - a rebuilt `recordAudit(context, fields)`. It does nothing when `context` is falsy, as the real one does. Otherwise it calls the replacement `emitAuditEvent` with `actual.buildAuditEvent(context, fields)`.

## Relationships

- Wraps `src/infrastructure/observability/audit.ts`. It loads the real module via `jest.requireActual` and reuses its `buildAuditEvent` and the `recordAudit` signature.
- The integration and contract tests listed in the neighbors (access, account, and cart modules) are consumers. Each one declares its own module replacement using `auditPortMock()` and then calls `observePort` on the audit emit function where a `spyOn` would otherwise stand.

## Notes

- `jest.mock` is hoisted per module registry, so it can't be applied from a helper. Each test file must declare the replacement itself, or `observePort` throws.
- The documented usage loads this file through the `@tests/ports` alias: `jest.requireActual<typeof import('@tests/ports')>('@tests/ports').auditPortMock()`.
- `recordAudit` has to be rebuilt because the real one closes over its own module's `emitAuditEvent`, which the override can't reach.
- The header mentions `emitAnalyticsEvent`, but this file only provides an `auditPortMock` factory. Analytics tests use `observePort` on an analytics port mocked elsewhere.
