---
source: tests/support/response.ts
source_sha256: c58a0c14381ef8f80f601387a459b44a9e83ac9caeaf2ea43172c127c2f7d280
context_sha256: c83822e333170b5dccf8654e766f7fbe30a2556c09769eda42818d6bffbe740f
generated_at: 2026-12-14T16:04:33.607433+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/response.ts

## Purpose
Test helpers that narrow a service result of type `ResponseSuccess<T> | ResponseReject` to one arm without an inline `as` cast at each call site. Each helper asserts the arm first, so a response that took the wrong branch fails with a clear "success was/wasn't X" assertion. Without that, a bare cast would succeed and the failure would show up later as an `undefined` property read.

## Key elements
- `asReject(response)`: expects `response.success` to be `false`, then returns the value typed as `ResponseReject`.
- `asSuccess<T>(response)`: expects `response.success` to be `true`, then returns the value typed as `ResponseSuccess<T>`. The doc comment notes that `data` is already required on `ResponseSuccess`.

## Relationships
- Imports the types `ResponseReject` and `ResponseSuccess` from `src/infrastructure/http/response.ts` (via the `@infrastructure/http/response` alias). It is a type-only import.
- The integration tests listed as neighbors are its consumers. They span the account, addresses, cart, delivery, invoicing and notes modules, and use these helpers to narrow service results before asserting on them.

## Notes
- The assertion uses the global `expect`, with no import in this file. It therefore only works in the test runner environment.
- The narrowing is still an `as` cast under the hood. What the helpers add is the runtime `expect` before the cast.
