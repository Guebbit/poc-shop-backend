---
source: tests/load/browse.js
generated_at: 2026-12-14T15:53:14.238518+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/load/browse.js

## Purpose
A k6 load-test script for the anonymous read path of the storefront. It ramps virtual users, walks several catalogue endpoints, and uses `thresholds` to produce a pass/fail verdict the shell can act on. It complements `npm run bench` (`hit.js`), which hits one URL at flat concurrency and only reports numbers.

## Key elements
- `BASE_URL`: read from the `BASE_URL` env var, defaulting to `http://localhost:3000`.
- `options.stages`: ramp to 20 VUs over 20s, hold at 20 for 40s, then ramp down to 0 over 10s.
- `options.thresholds`:
  - `http_req_duration`: `p(95)<400`.
  - `http_req_failed`: `rate<0.01`.
  - `checks`: `rate>0.99`.
- Default function (one iteration per VU loop):
  - `catalogue` group: `GET /products`, checking for status 200 and a non-empty `items` array. If the first item has an id, it then fetches `GET /products/{id}` and checks for 200.
  - `facets` group: `GET /products/facets`, checking for status 200.

## Relationships
No graph neighbors are listed, and the file imports nothing from the repository. It depends only on k6's `k6/http` and `k6` (`check`, `group`) modules. It interacts with the outside world in two ways:
- It sends HTTP requests to a running storefront API at `BASE_URL`, using the `/products`, `/products/{id}` and `/products/facets` endpoints.
- It is run through `npm run bench browse`. Its header comments describe it as a companion to `hit.js`, which is also run via `npm run bench`. `hit.js` is the flat-concurrency benchmark, and its p95 is the figure used to seed this script's thresholds.

## Notes
- The threshold values are placeholders, set where the API comfortably passes. To seed real ones, start the stack, run `npm run bench`, read the p95, and set `p(95)` to roughly 1.4x it. They are meant to catch regressions, not to express ambitions.
- It is deliberately not a CI gate. Load results depend on the machine, so shared runners make it noisy. Run it by hand against a stack you control, or nightly against a fixed environment.
- Usage: `BASE_URL=http://localhost:3000 npm run bench browse`. `VUS` and `DURATION` apply only to `hit.js`. This script's load comes from `stages`.
- The detail fetch is intentional. It exercises the id lookup and its cache, rather than repeating one endpoint.
- The ramps exist so that a connection pool that only breaks under a rising edge has a chance to fail.
