---
source: tests/load/checkout.js
source_sha256: 722623e845a478f8f66e1f2c1b377ffe0774028a629785ee9ca61b1b5bcf7a57
context_sha256: 1af90fbd8bd00cce7b953dd7ef71e48226f7c9f9be2af3e9a78c53023d3917bf
generated_at: 2026-12-14T15:53:21.027619+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/load/checkout.js

## Purpose
A k6 load script for the write path: log in, add a product to the cart, and check out. It exists to test whether the stock-reservation logic (`reserveForOrder`) stays correct and acceptably fast under concurrent contention, which a single-URL GET flood (`hit.js`) can't show. It complements `tests/integration/concurrency/cart-races.test.ts`, which proves correctness with two racing callers.

## Key elements
- `options`: Ramps to 10 VUs over 20s, holds for 40s, then ramps down over 10s. Thresholds: `http_req_duration` p(95)<800ms, `http_req_failed` rate<0.02, `checks` rate>0.95. The file calls these placeholders.
- `login()`: POSTs credentials to `/account/login` on every iteration and returns the `token` from the JSON response (or undefined). It checks for a 200.
- `default` function: The per-VU iteration. It logs in and returns early if there is no token. It then runs two groups:
  - `fill the cart`: GETs `/products`, takes `items.0.id`, and POSTs it to `/cart/items` with quantity 1. The check accepts 200 or 201.
  - `check out`: POSTs `/cart/checkout`. The check accepts 200, 201, or 409.
- Config: `BASE_URL` (default `http://localhost:3000`), `K6_EMAIL` (default `customer@example.com`), and `K6_PASSWORD` (default `password`).

## Relationships
`tests/replicas/support/client.ts` is the only graph neighbor. This file doesn't import it or reference it by name, so the content shows no direct interaction.

## Notes
- **It writes.** It creates orders and moves stock. Run it only against a throwaway database and re-seed with `npm run scenario:apply:reset`.
- **One shared account.** Every VU signs in as the same seeded customer, on purpose, so simultaneous checkouts contend on the same stock. The credentials come from `SEED_USER_EMAIL`/`SEED_USER_PASSWORD` in `scenarios/accounts.ts`. Change them there, not here.
- **409 counts as a pass.** A refused checkout under contention is the reservation logic working correctly.
- **Login on every iteration.** It is not done once in `setup()`, because a shared token would test a cache rather than the login path.
- **Load settings.** `VUS` and `DURATION` apply only to `hit.js`. This script's load comes from `stages`.
- **Running it.** `BASE_URL=http://localhost:3000 npm run bench checkout`. `tests/load/browse.js` is the reference for setting real thresholds.
- **Peak load.** The stages peak at 10 VUs, although the header comment mentions fifty simultaneous checkouts.
