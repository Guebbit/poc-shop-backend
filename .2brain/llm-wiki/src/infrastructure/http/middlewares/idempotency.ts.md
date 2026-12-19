---
source: src/infrastructure/http/middlewares/idempotency.ts
source_sha256: d75a68c61fc308e903c18fbecc2cde74c1411d87ab9e4ee7f499d5c46e76567f
context_sha256: 4e398d459dedf4ed83288fce04d78f17992fe17ef8724260bc7fad9abdc195a2
generated_at: 2026-12-19T11:01:02.279795+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/middlewares/idempotency.ts

## Purpose
Express middleware for the `Idempotency-Key` header, which makes retried writes safe. It is mounted per route and never globally. Most routes treat the key as optional. Do-not-retry operations (a repeat would move money or stock twice) require it and refuse a missing key with 400. The ledger is stored in Mongo rather than Redis, because Redis runs with `allkeys-lru` and could evict a live record. That eviction would turn into a silent duplicate write.

## Key elements
- `IDEMPOTENCY_KEY_HEADER` / `KEY_PATTERN`: the header is read as `idempotency-key`. A key is 1–200 characters of `[\w-]`, either bare or quoted (a Structured Field String).
- `hasPrototypeKey(value)`: recursively detects an own `__proto__` key in a body. `canonicalize` from `@guebbit/js-toolkit` silently drops that key, so such bodies are refused instead of being mis-fingerprinted.
- `fingerprintOf(request)`: a keyed pseudonym (`pseudonymise('idempotency', …)`) of the method, the concrete path (`baseUrl + path`, not the route template) and the canonicalized body. It is keyed rather than a bare hash because bodies can carry plaintext passwords. A reused key with a different fingerprint is treated as a client bug.
- `callerKeyOf(request)`: `request.caller?.id`, or `ip:<ip>` for public routes. It scopes the `(key, caller)` unique index so one caller cannot read another's cached reply.
- `StoredRecord`: a `Pick` of `IdempotencyRecordDocument` holding the fields needed to replay a response (state, fingerprint, status, body, location, contentType, headers, timestamps).
- `DoNotRetrySubject`, `OutcomeUnknownFacts`, `OutcomeUnknownSink`, `registerOutcomeUnknownSink(sink)`: a port that lets another module register a fire-and-forget notifier. It tells staff when a do-not-retry key's outcome is unknown. Sinks must not throw or reject. Running with no sink registered is supported.
- `Claim` / `DoNotRetryFacts`: the internal bundle for one request's claim, made of the key, caller, fingerprint and optional do-not-retry subject facts.
- `pendingMarks` / `settleIdempotencyMarks(timeoutMs)`: tracks the in-progress "done" writes, which happen after the response is sent. It waits for them via `settleWithin`, so a shutdown does not leave a key stuck `in_flight`.
- `REPLAYED_HEADERS` / `replayedHeadersOf(response)`: `WWW-Authenticate`, `Allow`, `ETag` and `Content-Location` are stored and replayed. `Retry-After` is deliberately excluded.
- `IN_FLIGHT_LEASE_MS` (5 min) / `isAbandoned(existing)`: an `in_flight` record older than the lease counts as abandoned. An ordinary key may then run the handler again. A do-not-retry key answers a stored 409 "outcome unknown" and runs nothing.
- `requireIdempotencyKey` is named in the module doc as the do-not-retry variant. Its definition is not in the visible portion.

## Relationships
- `src/infrastructure/http/middlewares/idempotency-model.ts`: provides `idempotencyRecordModel` and `IdempotencyRecordDocument`, the Mongo ledger with TTL expiry.
- `src/infrastructure/http/response.ts`: `markDoNotRetry` and `rejectResponse` are used to build refusals.
- `src/infrastructure/http/preconditions.ts`: `keepEtag`.
- `src/infrastructure/persistence/mongo-errors.ts`: `isDuplicateKey` detects a lost claim race on the unique index.
- `src/infrastructure/persistence/create-repository.ts`: `toStoredId`.
- `src/infrastructure/adapters/logger.ts`, `src/infrastructure/security/pseudonymise.ts`: logging and the keyed fingerprint.
- `src/infrastructure/i18n/index.ts`: `t`, for localized refusal messages. `src/infrastructure/i18n/context.ts` is a neighbor, but its use isn't visible in the shown portion.
- `src/domain-primitives/time.ts`: `MINUTE_MS`, for the lease.
- `src/infrastructure/runtime/settle.ts`: `settleWithin`. `src/infrastructure/runtime/server-lifecycle.ts` is a neighbor, and presumably calls `settleIdempotencyMarks` at shutdown, though this isn't visible here.
- `@api/error-codes`: `ERROR_CODES`.
- `docs/understand/idempotency.md`: the design doc the module references (`#how-it-works`, `#which-id`).
- `src/infrastructure/observability/analytics/index.ts` and `scripts/docs/generate-role-matrix.ts` are neighbors, but no interaction is visible in the shown portion.

## Notes
- No 429 ever reaches the ledger. Every budget refuses before the key is claimed, and a handler must not answer 429 after a write.
- The fingerprint uses the concrete path on purpose. A template-based fingerprint would replay A's answer for B on routes like `/note/:id/archive`.
- A stored 503 never replays `Retry-After`, since the key could never succeed under it.
- An expired lease means the lease ran out, not that the attempt is dead. Do-not-retry keys therefore treat it as "unknown" rather than "free".
