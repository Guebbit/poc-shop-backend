---
source: src/modules/account/tests/unit/account-view-keys.test.ts
source_sha256: 81750a2934da04ec13f22371c666ff14c8e79ec502c2402fca0fb4c46869303d
context_sha256: 748ad7c135ec643153673926409e6e350e91fc009b40810b0ded126d7abda1a3
generated_at: 2026-12-14T11:57:05.500723+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/unit/account-view-keys.test.ts

## Purpose
A type-level guard test for `AppModule['accountView']`. It checks that a module's `accountView` part can add its own members to the account answer but cannot set a member the base `account` answer fills itself. The type is the guard, so `tsc` checks this file more than jest does.

## Key elements
- `addsOwnMember`: an `AppModule['accountView']` that resolves `{ purchaseHold: { until, reason, setAt } }`. It must compile.
- `setsBaseMember`: the same shape, but it also sets `abilities` (a base member). It is marked `// @ts-expect-error`, so it must fail to compile.
- `describe('AppModule.accountView')`: one jest test that only asserts `[addsOwnMember, setsBaseMember]` has length 2. It exists so the file runs as a test.

## Relationships
- `src/kernel/registry.ts`: provides the `AppModule` type, whose `accountView` member is under test.
- `src/modules/account/session/account-view.ts`: imported for its side effects only (`import '../../session/account-view'`). The test doesn't use anything it exports. Its likely role, which the file doesn't show, is to bring in the `accountView` typings so the `AppModule` type includes them.

## Notes
- The real assertion is compile-time. If a base key such as `abilities` ever becomes settable, the `@ts-expect-error` becomes an unused-directive error under `tsc`. The jest assertion would still pass.
- The functions are never called. They only need to type-check.
