---
source: src/kernel/outbox.ts
source_sha256: d14d8787711184d42834c543c67da2d7d6b098db82dc58c0b9b21ccddd999397
context_sha256: 1756f1929c3886c8a7c248d318d8c1a14e20001a08b74f3127c08633d83064a9
generated_at: 2026-12-14T11:21:05.782592+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/outbox.ts

## Purpose
Implements the transactional outbox. A domain event is written as a Mongo row in the same transaction as the state change it announces, and a relay publishes it afterwards. The in-process bus in `./events` has no durability. This is the durable path for events that must not be lost.

Guarantees:
- **Delivery:** at-least-once. A row is marked published only after every consumer returned, so a crash in between re-dispatches it.
- **Ordering:** per aggregate. The oldest unpublished row blocks that aggregate's later rows.
- **Failure:** retried with exponential backoff, then parked as `dead`. A dead row never blocks its aggregate.

## Key elements
- `OUTBOX_EVENT_DEAD` (`'outbox.event_dead'`): the channel for the "event died" notice. It is a plain in-process emit, not an outbox row, because a row about the outbox could itself die and loop.
- `OutboxStatus`: `'pending' | 'published' | 'dead'`. `dead` is terminal and needs an operator.
- `OutboxEventDocument` / `OutboxEventModel`: the row type. Fields are `name`, `payload`, `aggregateId`, `status`, `attempts`, `nextAttemptAt`, `lockedUntil`, `leaseToken`, `lastError`, `publishedAt` and `createdAt`.
- `outboxEventModel`: the Mongoose model, with collection `outboxevents`.
  - **Schema:** `minimize: false`, so an empty `{}` payload survives a save. It has `createdAt` only, no `updatedAt`.
  - **Serialization:** `leaseToken` is omitted from `toJSON` via `applySerialization`.
  - **Indexes:** `{status, createdAt, _id}` serves the relay's read. A TTL index on `publishedAt` expires after `NODE_OUTBOX_RETENTION_DAYS * DAY_SECONDS`.
- `outboxBackoffMs(failedAttempts)`: returns `min(backoffCapMs, backoffBaseMs * 2^(n-1))`, using values from the generated outbox rule data (`outboxRuleData`). The doc comment gives 5s, 10s, 20s and so on, and there is no jitter.
- `enqueueOutboxEvent(name, payload, aggregateId, session)`: inserts a pending row with `nextAttemptAt = now`. The `ClientSession` is required, so the row becomes visible only when the caller's transaction commits and disappears if it aborts.
- `RelayResult`: `{ published, retried, dead }` counts for one relay pass.
- Internal helpers:
  - `findHeads(limit)`: aggregates each aggregate's oldest pending row. The head is picked before the due filter (`nextAttemptAt` reached, lease free), so a head in backoff or held by another relay keeps later rows waiting.
  - `claim(row)`: one atomic `findOneAndUpdate` that sets `lockedUntil` (from `NODE_OUTBOX_LEASE_SECONDS`) and a fresh `leaseToken` (UUID). It returns the token and attempts, or `null` if a peer holds the row.
  - `isDomainEventName`: checks a stored name against `DOMAIN_EVENT_NAMES`.
  - `dispatch(row)`: never rejects. It validates the name and the payload (`DOMAIN_EVENT_SCHEMAS[name].safeParse`), then calls `emitDomainEvent` with `{ eventId: String(row._id), aggregateId }`. It returns `undefined` on success, or a failure message for an unknown name, a schema failure, a failed consumer or a thrown error.

## Relationships
- **`./events`** supplies `emitDomainEvent` (the dispatch target) and `domainEventsWired`, which is imported here.
- **`@types`** supplies `DOMAIN_EVENT_NAMES`, `DOMAIN_EVENT_SCHEMAS`, `DomainEventMap` and `DomainEventName`.
- **`@kernel/config`** supplies `outboxConfig()`: retention days and lease seconds.
- **`infrastructure/observability/metrics-outbox`** supplies the counters (`outboxEventsPublishedTotal`, `outboxEventsRetriedTotal`, `outboxEventsDeadTotal`) and `setOutboxPendingReader`.
- **`infrastructure/adapters/logger`** supplies the logger, used for the stale-lease warning.
- **`infrastructure/persistence/serialize`** supplies `applySerialization`.
- **`infrastructure/runtime/database`** supplies `withTransaction`, whose session callers pass to `enqueueOutboxEvent`.
- **`domain-primitives/time`** supplies `DAY_SECONDS`.
- The `src/modules/account/services/*` files (`erasure-ledger`, `export-job`, `password`, `profile`) are graph neighbors. They are likely the callers that enqueue events, but the visible part of this file doesn't confirm that.
- `src/app/jobs.ts`, `src/app/process-boot.ts`, `scripts/ops/prepare-job.ts` and `scenarios/support/live-broker.ts` are also neighbors. The visible code doesn't show how they interact with this file. The header mentions a `sweep:outbox` job as the backstop relayer.

## Notes
- **Relayers:** the writer nudges a relay right after commit (fast path), and `sweep:outbox` runs one on a schedule (backstop). Both are safe together because each claim carries its own `leaseToken`. A relay whose lease lapsed mid-dispatch finds the token changed, writes nothing, counts nothing and logs a warning.
- **Duplicates:** consumers where a duplicate does harm (stock, money, webhook fan-out) must dedupe on `meta.eventId`. A mail may repeat.
- **Unknown events:** an unknown event name or a payload failing its schema is retried, not killed at once, because a rolling deploy may land the retry on a newer build that knows it. Unknown payload fields are dropped, not refused.
- **Lease length:** the lease must outlast one dispatch, or a slow dispatch gets duplicated.
- **TTL index:** changing `NODE_OUTBOX_RETENTION_DAYS` and restarting fails the boot until `npm run db:sync` rebuilds the index. Dead rows have no `publishedAt`, so they are never expired.
- **Claim filter:** it repeats `findHeads`' due predicates because the row may have changed between the read and the write.
- **Docs:** see `docs/understand/outbox.md#using-it`.
