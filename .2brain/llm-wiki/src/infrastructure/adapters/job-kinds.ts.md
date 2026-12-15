---
source: src/infrastructure/adapters/job-kinds.ts
source_sha256: f74f18331b02cf2228d9b67f5062455e30ed4a148313e3f47809d35b7d54c976
context_sha256: 31a985f4987afd153d51193174d3e1498bd5eb27a3189102b33c54587084e0fd
generated_at: 2026-12-14T10:49:24.659356+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/job-kinds.ts

## Purpose
Defines the kinds of work a job channel can carry (`light`, `external`, `heavy`) and which worker role takes which kind. It exists because one process can't be sized for all three. The standard `worker` handles cheap, I/O-bound jobs with many in flight. `worker-heavy` handles heavy jobs one at a time under a memory cap, so a burst of uploads can't starve a mail.

## Key elements
- `JOB_KINDS` — the readonly tuple `['light', 'external', 'heavy']`, cheapest first.
- `JobKind` — the union type derived from `JOB_KINDS`.
- `KINDS_OF_ROLE` (module-private) — maps each `WorkerRole` to the kinds it takes: `standard` takes `light` and `external`, and `heavy` takes `heavy`.
- `isServedBy(role, consumer)` — returns whether a worker in `role` takes a consumer's jobs. `consumer` is any object with a `kind: JobKind`.

## Relationships
- Imports the `WorkerRole` type from `src/infrastructure/runtime/config.ts`. `KINDS_OF_ROLE` is keyed on it, so every role must be covered.
- Is exercised by `tests/unit/infrastructure/adapters/job-kinds.test.ts` and `tests/integration/job-drain.test.ts`.
- Sits alongside `src/infrastructure/adapters/job-drain.ts`, `src/app/workers.ts` and `src/kernel/registry.ts` in the dependency graph. The file itself doesn't show how they call it.

## Notes
- Each consumer declares its own `kind`, so a new consumer fails to compile until it has one. No central channel-to-kind table needs editing here.
- The `light` kind is currently unused by any channel.
- The twin backends share channel names, but each decides its own sizing. Sizing is not part of this contract.
- Further background is in `docs/understand/rabbitmq.md#job-kinds`.
