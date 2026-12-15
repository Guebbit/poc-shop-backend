---
source: tests/support/ownership-sweep.ts
source_sha256: d558eb8a84c9ec616d6e6c03b1b2a3b7c3b3790dce5e31907f54d9b9c63a5831
context_sha256: b362ccd4e0ff73af38da99f5b2171eaad5d5a4d6fd7d7b3a7ca1963d16ae862b
generated_at: 2026-12-14T16:02:51.571897+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/ownership-sweep.ts

## Purpose
Shared machinery for the two ownership contract sweeps. It sends one request as customer B and compares B's answer for another customer's id (the "foreign" id) against B's answer for an id that does not exist (`MISSING_ID`). The goal is to show that the API doesn't reveal whether a foreign id exists.

## Key elements
- `Verb` – the HTTP verbs the contract uses (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`).
- `Attempt` – one request: `method`, `path` (foreign id already substituted), `bearer` (the `Authorization` value), and optional `query` and `body`.
- `DocumentedAnswer` – what the contract says a foreign id answers:
  - `status`
  - optional `code` (compared with `errors[0].code`)
  - optional `emptyPage` (expects 200 with `items: []`)
  - optional `without` (a string that must not appear in the response body)
- `OwnedCase` – one owned id under test:
  - `key` (the `OWNED_*` key)
  - `answer`
  - `aim(foreign)`, which builds the attempt aimed at a foreign or a missing id
  - optional `prepare()`
  - optional `control()`, a request with B's own id
  - optional `controlPassed(response)`
- `send(attempt)` – sends the request through the real app via `api()` from `./http`. It sets the `Authorization` header and the query string, and sends the body if there is one.
- `judge(owned, watch)` – runs a case and returns an array of one-line problem strings, empty if the case holds. Each message is prefixed with the case `key`.

## How `judge` works
1. Runs `prepare`, then snapshots `watch()`.
2. Sends the foreign and missing requests, then snapshots `watch()` again.
3. Checks, in order:
   - Neither answer is a 422.
   - **Parity:** the foreign and missing answers have the same status, `errors` and `items`.
   - **Documented:** the status matches the contract, plus the error code, empty page and `without` checks where set.
   - **Unmoved:** the watched data is unchanged between the two snapshots.
   - **Control:** if `control` is set, B's own id must pass. The default pass test is `status < 300`, unless `controlPassed` overrides it.

## Relationships
- Imports `api` from `tests/support/http.ts` to issue supertest requests against the app.
- Its neighbors `tests/contract/ownership-contract.test.ts` and `tests/contract/ownership-shop.contract.test.ts` are the two sweeps this module is written for. They build `OwnedCase` objects and call `judge`/`send`.
- `tests/support/api.ts` is a graph neighbor, but this file doesn't import it directly.

## Notes
- A 422 is always a failure. It means the request never reached the ownership lookup.
- The control exists so that matching foreign and missing answers can't be explained by both attacks stopping at the same earlier refusal, such as an empty cart, a step-up 401 or a limiter 429.
- `control` is omitted for path ids, because their 404 already pins the answer.
- `shapeOf` compares only `status`, `errors` and `items` from the response.
- `watch` results are compared via `JSON.stringify`, so they must be plain data.
- `send` casts `method.toLowerCase()` to `Lowercase<Verb>` only to keep the literal type for supertest's method names.
