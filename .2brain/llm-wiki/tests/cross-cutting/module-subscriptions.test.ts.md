---
source: tests/cross-cutting/module-subscriptions.test.ts
source_sha256: d48e1b3fcf99f598187b841c57dd4a26cc03424f4ba5b2b31a18e54f0302c11f
context_sha256: 958fdb9d408462cd760c6b05b724b3d96c325360294416cdb55b85df9628183b
generated_at: 2026-12-14T15:26:30.892466+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/module-subscriptions.test.ts

## Purpose
A cross-cutting Jest suite that checks every enabled module's `subscribe()` hook. `subscribe` is pure behaviour: it only exists as the side effect of being called at boot, so an emptied body leaves the module registered and otherwise healthy while it silently stops reacting to events. This suite makes that failure visible.

## Key elements
- **`jest.mock('@kernel/events', ...)`**: Keeps the real exports but replaces `onDomainEvent` with a `jest.fn()`. Hooks can then be called and their registrations read without running handlers or leaking subscriptions into other suites.
- **`subscribers()`**: Returns the `enabledModules` that declare a `subscribe` hook.
- **`subscriptionsOf(appModule)`**: Clears the mock, calls `appModule.subscribe!()`, and returns the event names passed to `onDomainEvent`.
- **`beforeEach`**: Clears the `onDomainEvent` mock before each test.
- **Tests** (`describe('module subscriptions')`):
  - *Canary*: at least one module subscribes, so an empty sweep can't make the other tests pass vacuously.
  - *At least one handler per hook*: flags modules whose `subscribe()` registers nothing.
  - *Handler is a function*: flags registrations where the second argument is not a function. A missing handler would only fail at emit time, inside a try/catch that logs and continues.
  - *Each event once per module*: flags a module that subscribes to the same event name more than once.

Each test collects human-readable messages (module name plus problem) and asserts the list equals `[]`.

## Relationships
- `src/modules.ts`: supplies `enabledModules`, the set of modules swept.
- `src/kernel/registry.ts`: supplies the `AppModule` type, which has the optional `subscribe` hook and a `name`.
- `src/kernel/events.ts`: imported as `@kernel/events`. Its `onDomainEvent` is mocked. `emitDomainEvent` is only referenced in comments, to explain why a non-function handler fails silently.

## Notes
- The mock is `onDomainEvent` only, so everything else in the events module stays real.
- The duplicate check applies per module. Two different modules may subscribe to the same event.
- The comments say `app.ts` calls each `subscribe()` once at boot, which is why calling it again here is safe only because registration is mocked.
