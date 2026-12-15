---
source: tests/support/replay.ts
source_sha256: 006389493e2c0994f66a7fc843d7288495d49e7647de7a7ec499a01de771db83
context_sha256: d75bb06d63118f7d5f4bbcf50019edc0ca4cbd77e9da8c63e61c4bb838e8439c
generated_at: 2026-12-14T16:04:12.281508+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/replay.ts

## Purpose
Test helper that sends the same keyed request twice, the way a client retries after a lost answer. It exists because the idempotency ledger marks an attempt done without being awaited, so a retry landing in that gap can get a 409 while the first attempt is "still running". The helper repeats the retry until that clears.

## Key elements
- `sendTwice(send)`: takes a function that performs one attempt (returning a `PromiseLike<Response>`, a supertest `Response`). It resolves to `{ first, retry }`.
  - The first call's response is returned as `first`.
  - It then calls `send()` again for `retry`. While `retry.status === 409`, it waits 25 ms and resends, up to 40 times.
  - After 40 attempts, the last response is returned as-is, even if it is still 409.

## Relationships
The neighbor files are the idempotency integration tests (addresses create, cart add, orders note, tasks note), the notes API contract test, and the product-write contract test. They are the callers in the dependency graph. Each presumably passes a closure that sends the same request with a fixed `Idempotency-Key` and body, then compares `first` and `retry`. The only import in this file is the `Response` type from `supertest`.

## Notes
- The `send` callback must carry the same `Idempotency-Key` and body on every call. The doc comment states this requirement, and nothing in the file enforces it.
- Only a 409 triggers a retry. Any other status on the retry is returned immediately.
- The maximum wait is about 1 second (40 × 25 ms), plus request time.
- A persistent 409 is not raised as an error. The caller's assertions must catch it.
