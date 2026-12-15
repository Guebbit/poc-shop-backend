---
source: tests/load/browse.js
source_sha256: a2051b6371d154376fcdbcb050be29142b28dbd88e3b37f34a6d2c422b4610e0
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-15T06:40:37.052231+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/load/browse.js

## Purpose
A k6 load test for the anonymous storefront read path. It ramps virtual users, walks several catalogue endpoints, and uses `thresholds` to turn latency and error rates into a pass/fail verdict the shell can act on. Per its header comment, it complements `npm run bench`, which hits one URL at flat concurrency and only reports numbers.

## Key elements
- `BASE_URL`: from `__ENV.BASE_URL`, defaulting to `http://localhost:3000`.
- `options.stages`: ramps to 20 VUs over 20s, holds for 40s, then ramps down to 0 over 10s.
- `options.thresholds`:
  - `http_req_duration: p(95)<400`
  - `http_req_failed: rate<0.01`
  - `checks: rate>0.99`
- Default function, which runs two `group`s per iteration:
  - `catalogue`: GETs `/products` and checks for a 200 and a non-empty `items` array. If the first item has an id, it GETs `/products/{id}` and checks for a 200.
  - `facets`: GETs `/products/facets` and checks for a 200.

## Relationships
Standalone, with no graph neighbors. It imports only k6 built-ins (`k6/http`, `k6`) and targets a running HTTP API via `BASE_URL`.

## Notes
- The thresholds are placeholders. The header says to replace them: start the stack, run `npm run bench`, read the p95, and set `p(95)` to roughly 1.4x that value.
- It is deliberately not a CI gate. Results depend on the machine, so run it by hand or nightly against a controlled environment.
- Usage: `BASE_URL=http://localhost:3000 npm run bench browse`.
- `VUS` and `DURATION` apply only to the bench script `hit.js`. Here the `stages` set the load.
- The detail request is skipped if the list response has no first item id. The "list carries items" check still fails in that case.
