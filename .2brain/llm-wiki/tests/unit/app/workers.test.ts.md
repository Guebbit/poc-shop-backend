---
source: tests/unit/app/workers.test.ts
source_sha256: 52eaea25c9a30e618403cdb7f5e0b12f163804f208e8ac85c993a3b376135202
context_sha256: 28622ec884e60b0009d301d8ce2bf976430a8344e548759a6f00503a4430d805
generated_at: 2026-12-14T16:10:17.403772+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/app/workers.test.ts

## Purpose
Unit tests for `registerWorkers`. They check which queue consumers a worker binds for its role (`standard` or `heavy`) and that the held-job drain is started for that same role only after the consumers are bound. The `worker` and `worker-heavy` deployments run the same image, so this is the only place the role takes effect.

## Key elements
- **`bound`**: array that records each queue name when the mocked `consumeFromQueue` promise resolves.
- **`boundAtDrain`**: snapshot of `bound` taken at the moment `startJobDrain` is called. It is used to assert ordering.
- **Mocked `@infrastructure/adapters/queue`**: `isQueueEnabled` always returns `true`. `EMAIL_URGENT_QUEUE` is `worker.email.urgent`. `consumeFromQueue` records the queue asynchronously.
- **Mocked `job-drain`**: `startJobDrain` takes the `boundAtDrain` snapshot and then delegates to the `startJobDrain` jest mock.
- **Mocked `email.worker` and `image.worker`**: these supply the queue names `worker.email.send` and `worker.image.digest`, plus stub handlers and `registerImageWritebackResolver`.
- **Mocked `src/modules`**: `enabledModules` contains two modules. `webhooks` has an `external` consumer on `worker.webhook.deliver`. `account` has a `heavy` consumer on `worker.account.export`.
- **Test cases**:
  - The `standard` role binds `worker.email.send`, `worker.email.urgent` and `worker.webhook.deliver`.
  - The `heavy` role binds exactly `worker.account.export` and `worker.image.digest`.
  - A parameterized `it.each` over both roles checks that `startJobDrain` is called once, that its second argument is the role, and that all of that role's queues were already bound when the drain started.

## Relationships
- Imports `registerWorkers` from `src/app/workers.ts`, the unit under test. It is imported after the module mocks are declared.
- Uses `setEnvironment` from `tests/support/environment.ts` (aliased `@tests/environment`) to set `NODE_WORKER_ROLE` before each call.

## Notes
- The mocked `consumeFromQueue` resolves on a microtask. A drain started before the bindings settled would therefore see a short `boundAtDrain`, which is how the ordering assertion detects it.
- `beforeEach` resets `bound`, `boundAtDrain` and the `startJobDrain` mock calls.
- Assertions sort with `toSorted()`, so the order of bindings is not checked. Only the set of queues is.
- Per the mocked `kind` values, `external` consumers go with the standard role and `heavy` consumers with the heavy role. The mapping logic itself lives in `src/app/workers.ts`.
