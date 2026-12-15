---
source: src/infrastructure/http/middlewares/idempotency.ts
source_sha256: d75a68c61fc308e903c18fbecc2cde74c1411d87ab9e4ee7f499d5c46e76567f
context_sha256: a054beb10f4e42ef541ebef5008909d4dd47de30862773d462bf151b07c58db8
generated_at: 2026-12-14T11:02:14.755044+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/middlewares/idempotency.ts

## Purpose
Express middleware implementing `Idempotency-Key` handling so retried writes are safe. It is mounted per route (never globally). Most routes opt in at the header level: with no key, there is no protection and no refusal. Do-not-retry operations, where a repeat would move money or stock twice, require the key and answer 400 without one. The ledger is stored in Mongo rather than Redis, because the Redis cache runs `allkeys-lru` and could evict a live record and cause a silent duplicate write.

## Key elements
- `IDEMPOTENCY_KEY_HEADER` / `KEY_PATTERN`: the header name (`idempotency-key`) and the accepted key format. A key is 1–200 characters of `[\w-]`, either bare or wrapped in double quotes (a Structured Field String, as in the IETF draft). The pattern checks only length and character class, so a UUID matches but is not required.
- `hasPrototypeKey`: recursively detects an own `__proto__` key in a request body. `canonicalize` from `@guebbit/js-toolkit` silently drops that key, which would let two different bodies share a fingerprint. Such bodies are refused instead.
- `fingerprintOf`: builds the request fingerprint from method, concrete path (`baseUrl` + `path`, not the route template) and key-sorted canonical JSON body. The result goes through the keyed `pseudonymise('idempotency', …)`, not a bare hash, because bodies can contain plaintext passwords. A key reused with a different fingerprint is treated as a client bug.
- `callerKeyOf`: the scoping identity for the `(key, caller)` unique index. It is `request.caller.id`, or `ip:<address>` on public routes.
- `StoredRecord`: the subset of `IdempotencyRecordDocument` needed to decide an outcome (state, fingerprint, status, body, location, contentType, headers, timestamps).
- `DoNotRetrySubject` (`operation`, `subjectParam`): what a do-not-retry route declares when it mounts the key.
- `OutcomeUnknownFacts`: `DoNotRetrySubject` plus `tenantId`, `subjectId`, `since` and `recordId`.
- `OutcomeUnknownSink` / `registerOutcomeUnknownSink`: a port through which a module that cannot be imported from infrastructure registers itself to tell staff that an outcome is unknown. Implementations must not throw or reject. The sink may be unregistered (e.g. in unit tests).
- `Claim` / `DoNotRetryFacts`: internal bundle of key, caller, fingerprint and optional do-not-retry facts.
- `pendingMarks` / `settleIdempotencyMarks(timeoutMs)`: track the done-mark writes that happen after the response is sent, and wait for them (bounded) via `settleWithin`. This is for graceful shutdown.
- `REPLAYED_HEADERS` / `replayedHeadersOf`: the headers stored and replayed with a response: `WWW-Authenticate`, `Allow`, `ETag`, `Content-Location`. `Retry-After` is deliberately excluded.
- `IN_FLIGHT_LEASE_MS` (5 minutes) / `isAbandoned`: an `in_flight` record older than the lease is treated as abandoned. An ordinary key may run again. A do-not-retry key answers a stored 409 "outcome unknown", runs nothing, and notifies staff.
- `requireIdempotencyKey`: referenced in the module docs as the do-not-retry variant that refuses a missing key with 400. Its definition is beyond the visible portion of the file.

## Relationships
- `src/infrastructure/http/middlewares/idempotency-model.ts`: provides `idempotencyRecordModel` and the `IdempotencyRecordDocument` type for the Mongo ledger, with TTL expiry.
- `src/infrastructure/http/response.ts`: `markDoNotRetry` and `rejectResponse`, used to build the refusal and replay answers.
- `src/infrastructure/http/preconditions.ts`: `keepEtag`.
- `src/infrastructure/persistence/mongo-errors.ts`: `isDuplicateKey`, for detecting a lost race on the unique `(key, caller)` index.
- `src/infrastructure/persistence/create-repository.ts`: `toStoredId`, for the stored spelling of a subject id.
- `src/infrastructure/security/pseudonymise.ts`: the keyed hashing behind the fingerprint.
- `src/infrastructure/adapters/logger.ts`: `logger`.
- `src/infrastructure/i18n/index.ts`: `t`, for localised refusal messages. `src/infrastructure/i18n/context.ts` is also listed as a neighbour.
- `src/domain-primitives/time.ts`: `MINUTE_MS`, used for the lease.
- `src/infrastructure/runtime/settle.ts`: `settleWithin`, behind `settleIdempotencyMarks`. `src/infrastructure/runtime/server-lifecycle.ts` is a listed neighbour, presumably the shutdown caller.
- `@api/error-codes`: `ERROR_CODES`.
- `docs/understand/defences/business-logic.md` and `scripts/docs/generate-role-matrix.ts` are listed neighbours. The visible code does not show how they interact with this file.
- `src/infrastructure/observability/analytics/index.ts` is listed as a neighbour. The visible code does not show its use.

## Notes
- A 429 is never stored. Every budget refuses before the key is claimed, and handlers must not answer 429 after a write.
- The fingerprint uses the concrete path on purpose. A template-based fingerprint would replay one resource's answer for another (e.g. `/note/A/archive` vs `/note/B/archive`).
- The lease expiring means only that the lease ran out, not that the attempt is dead. A do-not-retry key therefore treats it as "unknown" rather than free.
- The done-mark is written after the response, so shutdown code should call `settleIdempotencyMarks`. Otherwise a key can be stranded `in_flight` and cause a false "outcome unknown" on retry.
- Further docs: `docs/understand/idempotency.md`.
