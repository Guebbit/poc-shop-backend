---
source: tests/load/hit.js
source_sha256: f92eed40518e67d5421ea4006ac983e0d25cc1f4c294e8279a83d8ee56fec134
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T15:53:30.333647+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/load/hit.js

## Purpose
A k6 script for a quick "how fast is this endpoint" check, run via `npm run bench`. It hammers a single URL at a constant number of virtual users and prints k6's standard summary (throughput, latency percentiles, failed-request rate). It sets no thresholds: it reports but does not judge pass/fail. The header contrasts it with `browse.js` and `checkout.js`, which ramp load, walk a user journey and assert.

## Key elements
- `TARGET`: the URL, built from `BASE_URL` (default `http://localhost:3000`) plus `TARGET_PATH` (default `/products`).
- `TOKEN`: optional bearer token read from the environment.
- `options`: constant load. `vus` comes from `VUS` (default 20) and `duration` from `DURATION` (default `30s`).
- default function: each iteration does `http.get(TARGET)`, adding an `Authorization: Bearer <TOKEN>` header when `TOKEN` is set. It then runs a `check` named `answers 2xx` (status 200–299).

## Relationships
No graph neighbors. The file imports only k6's built-in `k6/http` and `k6` modules, and its header refers to the `npm run bench` script that invokes it.

## Notes
- Usage: `npm run bench` (GET `/products`), `npm run bench hit /orders` (another path on the same host), or `TOKEN=<access token> npm run bench hit /orders` for routes that need a session.
- The header says the npm script passes `BASE_URL` and `TARGET_PATH` through. `TARGET_PATH` is the second argument of `npm run bench`. The header also says the `BASE_URL` default is `http://localhost:$NODE_PORT`, with 3000 when unset. The code itself hardcodes `http://localhost:3000` as the fallback.
- The `check` only records pass/fail in the k6 summary. It does not abort the run or fail it.
- The header suggests `npx autocannon -c 20 -d 30 -l <url>` as a lighter alternative that needs no container.
