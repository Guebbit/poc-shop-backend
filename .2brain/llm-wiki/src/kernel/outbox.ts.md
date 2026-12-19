---
source: src/kernel/outbox.ts
source_sha256: d14d8787711184d42834c543c67da2d7d6b098db82dc58c0b9b21ccddd999397
context_sha256: 59f24e5c10f5c476712ead91089fa2046a05871dbd7a0dabe7031c8708f19e92
generated_at: 2026-12-19T11:08:10.095733+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/outbox.ts

## Purpose
Implements the transactional outbox. A domain event is written in the same Mongo transaction as the state change it announces. A relay publishes it afterwards. The in-process bus (`./events`) has no durability, so this is the path for events that must not be lost.

Guarantees, as stated in the module doc:
- **Delivery:** at-least-once. A row is marked published only after every consumer returned. A crash in between re-dispatches it, so consumers where a duplicate does harm must dedupe on `meta.eventId`.
- **Ordering:** per aggregate. An aggregate's oldest unpublished row blocks its later ones.
- **Failure:** retried with exponential backoff, then parked as `dead`. A dead row never blocks its aggregate.

## Key elements
- `OUTBOX_EVENT_DEAD` (`'outbox.event_dead'`): channel for the dead-row notification. It is a plain in-process emit, not an outbox row, so it can't loop.
- `OutboxStatus` / `OutboxEventDocument` / `OutboxEventModel`: row types. Statuses are `pending`, `published` and `dead`. Fields include `name`, `payload`, `aggregateId`, `attempts`, `nextAttemptAt`, `lockedUntil`, `leaseToken`, `lastError`, `publishedAt` and `createdAt`.
- `outboxEventModel`: Mongoose model `OutboxEvent` (collection `outboxevents`).
  - `minimize: false`, so an empty `{}` payload is kept.
  - `leaseToken` is omitted from `toJSON` via `applySerialization`.
  - Indexes: `{status, createdAt, _id}` for the relay read, and a TTL index on `publishedAt`.
- `outboxBackoffMs(failedAttempts)`: `min(backoffCapMs, backoffBaseMs * 2^(n-1))`, with no jitter. The values come from the imported `outboxRuleData` (the comment gives 5s, 10s, 20s as the sequence).
- `enqueueOutboxEvent(name, payload, aggregateId, session)`: inserts a pending row inside the caller's transaction. The session is required. The payload is typed by `DomainEventMap`.
- `RelayResult`: `{ published, retried, dead }` counts for one relay pass.
- Internal helpers:
  - `findHeads(limit)`: aggregation that takes each aggregate's oldest pending row, then keeps only the heads that are due and unleased.
  - `claim(row)`: atomic `findOneAndUpdate` that sets a lease (`NODE_OUTBOX_LEASE_SECONDS`) and a fresh `leaseToken`. It returns `null` if a peer holds the row.
  - `isDomainEventName`: checks a stored name against `DOMAIN_EVENT_NAMES`.
  - `dispatch(row)`: never rejects. It validates the name and the payload (`DOMAIN_EVENT_SCHEMAS[...].safeParse`), then calls `emitDomainEvent` with `{ eventId, aggregateId }`. It returns `undefined` on success, or an error string.

The file also imports `outboxEventsPublishedTotal`, `outboxEventsRetriedTotal`, `outboxEventsDeadTotal`, `setOutboxPendingReader`, `domainEventsWired`, `withTransaction` and `logger`. The visible part of the file doesn't show how it uses them.

## Relationships
- `./events` (`src/kernel/events.ts`): `dispatch` publishes through `emitDomainEvent`. The in-process bus is the non-durable counterpart.
- `src/kernel/config.ts`: `outboxConfig()` supplies `NODE_OUTBOX_RETENTION_DAYS` and `NODE_OUTBOX_LEASE_SECONDS`.
- `src/infrastructure/observability/metrics-outbox.ts`: provides the published, retried and dead counters and `setOutboxPendingReader`.
- `src/infrastructure/persistence/serialize.ts`: `applySerialization` hides `leaseToken` on serialization.
- `src/infrastructure/runtime/database.ts`: provides `withTransaction`, whose session callers pass to `enqueueOutboxEvent`.
- `src/infrastructure/adapters/logger.ts`: logger. The module doc says a warning is logged when a stale lease is detected.
- `src/domain-primitives/time.ts`: `DAY_SECONDS` converts the retention days to the TTL.
- `docs/understand/layers.md`: neighbor in the dependency graph. The module doc itself links to an outbox usage doc.
- Callers such as `src/app/jobs.ts`, `src/app/process-boot.ts`, `src/modules/account/services/erasure-ledger.ts` and `src/modules/account/services/export-job.ts` are graph neighbors. The visible part of this file doesn't show how they interact with it.

## Notes
- The relay is triggered two ways. The writer nudges one right after commit (fast path), and the scheduled `sweep:outbox` job acts as the backstop. Both can run together because rows are claimed by lease.
- Every result write must carry the claim's `leaseToken`. A relay whose lease lapsed finds the token changed, writes nothing, counts nothing and logs a warning.
- `findHeads` picks the head before applying the due filter. This is deliberate: a head in backoff or held by another relay keeps its aggregate's later rows waiting, so skipping it would reorder events.
- `claim` repeats the due and lease predicates, because the row may have changed between the read and the write.
- Unknown event names and payloads that fail their schema are treated like a consumer failure: retried, then dead. This allows for rolling deploys, where a newer build may know the event. Unknown payload fields are dropped, not refused.
- Dead rows have no `publishedAt`, so the TTL index never removes them.
- Changing `NODE_OUTBOX_RETENTION_DAYS` and restarting fails the boot until `npm run db:sync` rebuilds the TTL index.
- The lease must outlast one dispatch, or a slow dispatch gets duplicated.
