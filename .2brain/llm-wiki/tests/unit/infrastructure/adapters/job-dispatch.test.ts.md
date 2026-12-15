---
source: tests/unit/infrastructure/adapters/job-dispatch.test.ts
source_sha256: a04fdcb27353b838c933bd6ca2d2e7245be02e0cd81cee8865860e4b4547ad00
context_sha256: 6278885cbd8483c21c50881c2dfbea510b2fe757241acb372faebe2da65b425b
generated_at: 2026-12-14T16:14:35.550979+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/job-dispatch.test.ts

## Purpose
Unit tests for `dispatchJob`, which decides where a job goes: the broker answers, the broker is down, or no broker is configured. The result (`published`, `held`, or `inline`) tells the producer whether it must run the work itself. A wrong `inline` would put heavy work back on a request thread during an outage, and a wrong `held` would lose a job nobody drains.

## Key elements
- **`publishToQueueMock`**: stands in for the queue adapter's `publishToQueue`. Each case sets whether it resolves `true` or `false`.
- **`isQueueEnabledMock`**: stands in for `isQueueEnabled`, which says whether a broker is configured.
- **`holdJobMock`**: stands in for `holdJob(channel, payload)` from the job store. It resolves `undefined` by default, set in `beforeEach`.
- **`loggerMock`**: a logger with `info`, `debug`, `warn` and `error` mocks. It is exposed through a getter in the `jest.mock` factory because `jest.mock` is hoisted above the `const`.
- **`JOB`**: the fixture `{ queue: 'worker.email.send', payload: { to: 'a@example.com' } }`.
- **Test cases** (all in `describe('dispatchJob')`):
  - Broker confirms: resolves `'published'` and holds nothing.
  - Publish returns `false` with the queue enabled: resolves `'held'`. `holdJob` is called with the job's queue name as the channel, plus its payload.
  - Publish returns `false` with the queue not enabled: resolves `'inline'` and holds nothing.
  - Publish returns `false`, the queue is enabled, and `holdJob` rejects (`'mongo down'`): resolves `'inline'`. `logger.error` is called with an object containing `queue: 'worker.email.send'`.

## Relationships
- Tests `dispatchJob` from `src/infrastructure/adapters/job-dispatch.ts` (imported as `@infrastructure/adapters/job-dispatch`).
- Mocks that module's collaborators and does not exercise them: `@infrastructure/adapters/queue` (`publishToQueue`, `isQueueEnabled`), `@infrastructure/persistence/job-store` (`holdJob`) and `@infrastructure/adapters/logger` (`logger`).

## Notes
- `jest.clearAllMocks()` runs before each case. `isQueueEnabledMock` and `publishToQueueMock` are not reset to defaults, so each case sets the values it needs.
- The module is imported after the `jest.mock` calls.
- Failure of the fallback store is treated as a degrade-to-`inline` case, and is logged rather than thrown.
