---
source: tests/support/ports.ts
source_sha256: 691f909c645c0cf6337096686b013b996ef303259b421198e9cc7fd96b2ba8a3
context_sha256: a45eb6d210f698014c74146120132132ec8a494ede58d6974fbfefb2d5a40c88
generated_at: 2026-12-15T06:41:18.615827+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/ports.ts

## Purpose
Test helpers for observing the observability ports (`emitAuditEvent`, `emitAnalyticsEvent`) without `jest.spyOn`. Namespace imports under CommonJS expose non-configurable getters, so `spyOn` throws `Cannot redefine property` under `@swc/jest` (the mutation config) and in Stryker's sandbox. The approach here is to replace the whole module with `jest.fn()`s, and this file supplies the helpers for that.

## Key elements
- **`observePort(port)`**: takes a function from a `jest.mock`-replaced module and returns it typed as `jest.MockedFunction<T>`. It calls `mockClear()` first, so recording starts from that line, as a `spyOn` inside an `it()` would. It throws a `TypeError` if the function isn't a mock (no `mockClear`). The error says the test file must declare the `jest.mock` itself.
- **`auditPortMock()`**: a factory for `jest.mock('@infrastructure/observability/audit', ...)`. It returns the real module's exports (via `jest.requireActual`) with two changes:
  - `emitAuditEvent` is a plain `jest.fn()`.
  - `recordAudit` is rebuilt to call that `jest.fn()` with `actual.buildAuditEvent(context, fields)`. It does nothing when `context` is falsy, like the real one.

## Relationships
- **`src/infrastructure/observability/audit.ts`**: the module being replaced. `auditPortMock` loads its real exports and uses `buildAuditEvent` and the `recordAudit` signature.
- **Integration and contract tests** in `access`, `account` and `cart` (for example `access.test.ts`, `login-paths.contract.test.ts` and `merge-effects.test.ts`): these are the consumers. Each one declares the audit module replacement itself, using `auditPortMock()`, and calls `observePort` on the mocked `emitAuditEvent` where a `spyOn` would otherwise go.

## Notes
- `jest.mock` is hoisted per module registry, so a helper can't apply it. Every test file must declare the replacement itself, or `observePort` throws.
- The `jest.mock` factory loads this file through the `@tests/ports` alias: `jest.requireActual<typeof import('@tests/ports')>('@tests/ports').auditPortMock()`.
- `observePort` clears call history on every call. A module-level `jest.fn()` would record from file load, which breaks `not.toHaveBeenCalledWith` assertions.
- The `recordAudit` replacement is needed because the real one closes over its own module's `emitAuditEvent`, which the override can't reach. It keeps a spy on `emitAuditEvent` seeing `recordAudit` calls too.
- The header mentions `emitAnalyticsEvent`, but only the audit module has a mock factory here. `observePort` works on any mocked function.
