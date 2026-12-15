---
source: src/infrastructure/http/middlewares/idempotency-model.ts
source_sha256: 30bceb732417a41f2f81c4a9687eaaceb35bcb9dd7445599d51263a798e00162
context_sha256: 7bd05fcb6bbfc22b1d18dd88ded695357c13ee621e1af493555351b8fa29bc1a
generated_at: 2026-12-14T11:01:50.342337+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/middlewares/idempotency-model.ts

## Purpose
Defines the Mongoose schema and model for the idempotency ledger: one document per `(key, caller)` that stores a retried write's fingerprint and, once the handler has answered, its outcome. The read/write flow built on it lives in `idempotency.ts`. The model is infrastructure-owned rather than owned by a module, the same exception the rate-limit store makes. The collection belongs to no domain, so a module would add a registry entry, manifest and folder for nothing.

## Key elements
- `IdempotencyRecordState`: the type `'in_flight' | 'done'`, derived from the `IDEMPOTENCY_RECORD_STATES` const that also feeds the schema's `enum`.
- `IdempotencyRecordDocument`: the document interface. Fields:
  - `key`, `caller`, `fingerprint` and `state`.
  - Optional `status` and `body`, which are absent until the handler answers.
  - Optional replay data: `location` (the `Location` header of a 201), `contentType`, and `headers` (a name-to-value map for `Retry-After`, `WWW-Authenticate` and `Allow`).
  - Timestamps `createdAt` and `updatedAt`.
- `IdempotencyRecordModel`: the `Model` type for that document.
- `idempotencyRecordModel`: the exported model, registered as `IdempotencyRecord` and stored in the collection `idempotencyrecords`.
- Schema details:
  - `key`, `caller`, `fingerprint` and `state` are required, and `state` defaults to `'in_flight'`.
  - `body` and `headers` are `Mixed`, because the response shape varies per route.
  - `timestamps: true` is enabled.
- Indexes:
  - `idempotency_key_caller_unique`: a unique index on `{ key, caller }`, which acts as the lock. An insert either succeeds or hits E11000, and `idempotency.ts` treats that collision as the signal to branch into the in-flight, replay or mismatch path rather than as an error.
  - `idempotency_createdAt_ttl`: a TTL index on `createdAt` with `expireAfterSeconds = retentionHours * HOUR_SECONDS`.

## Relationships
- `@infrastructure/http/config`: `idempotencyConfig().NODE_IDEMPOTENCY_RETENTION_HOURS` sets the retention window.
- `@domain-primitives/time`: supplies `HOUR_SECONDS` to convert retention hours to TTL seconds.
- `idempotency.ts`: the middleware that uses this model and its state branching.
- The contract, integration and unit tests listed as neighbors exercise this ledger through the middleware, covering caller scoping, server faults, retention and the unknown-outcome case.

## Notes
- Retention is read once at import time. Changing `NODE_IDEMPOTENCY_RETENTION_HOURS` and restarting fails the boot, because Mongo will not change an existing TTL index's `expireAfterSeconds` in place. Run `npm run db:sync` to drop and rebuild the index. The same caveat applies to the other TTL indexes in the repo.
- A record is a ledger entry, not a durable record of the write itself. The retention window is meant to outlast client retry backoff but stay short.
