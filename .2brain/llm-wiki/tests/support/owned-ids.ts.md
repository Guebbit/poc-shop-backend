---
source: tests/support/owned-ids.ts
source_sha256: 1958a594e257152c704e449f52cf7665640689c6948bba2bc21cd279d4e2e223
context_sha256: 75dd88836f727dbaedea2993bd5db806034f2586fd4e4f20fa77eaf7bfb322f2
generated_at: 2026-12-14T16:02:43.410461+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/owned-ids.ts

## Purpose
A hand-maintained catalog of every id a customer can put in a request (path, body, query), classified by what it is. The ownership contract sweeps use it to check one claim: another customer's id must answer exactly like an id that does not exist. For lists, which have no id to swap, the claim is that reading as one customer returns none of another customer's rows. Classification is manual. A completeness check derives all ids from the mounted routes and `openapi.yaml`, and fails if one appears in no list or a list entry is no longer derived.

## Key elements
- `OwnedId` — `{ key, module }`. `key` is `METHOD /path/:param` for path ids, `METHOD /path#field` for body or query ids (`[]` marks arrays, e.g. `lines[].productId`), or `METHOD /path` for lists. `module` is the folder under `src/modules/` that mounts the route.
- `of(module, keys)` — internal helper that builds `OwnedId[]` for one module.
- `NOT_AN_OWNED_ID` — ids that name no row anyone owns (method or provider names, public products).
- `NOT_AN_ID_BY_NAME` — `*Id` request properties not typed `Id` (currently `shippingMethodId`). The tripwire fails on any other.
- `OWNED_PATH` — path ids; a foreign row must answer 404 like a missing one.
- `OWNED_BODY` — body ids; a foreign row must answer like a missing one, with the documented status.
- `OWNED_FILTER` — list filters; a foreign id narrows the list to an empty page.
- `NotAList` / `NOT_A_LIST` — customer reads with no path id that are not lists of owned rows, each with a `reason` (for example the account document, or `GET /returns/options`, covered by `OWNED_BODY`).
- `OWNED_LIST` — lists of the caller's rows. Seed A twice and B once, read as A, and none of B's markers may appear. It also includes the cart, summaries and the notifications stream.
- `OWNED_EXPORT` — `GET /account/export/file`, swept once for all modules by the cross-cutting export isolation test.
- `OWNED_WRITE` — id-less "act on all of mine" writes. These are not derived, so the sweeps only check each entry is still mounted.
- `FAMILIES` — `NOT_AN_OWNED_ID`, `OWNED_PATH`, `OWNED_BODY` and `OWNED_FILTER`, grouped for the completeness check.
- `LIST_FAMILIES` — `NOT_A_LIST`, `OWNED_LIST` and `OWNED_EXPORT`, grouped for the list completeness check.

## Relationships
- `tests/contract/ownership-contract.test.ts` and `tests/contract/ownership-shop.contract.test.ts` are the sweeps named in the module doc. They hold each `OWNED_*` entry to the claim above. The shop sweep presumably covers the shop-module entries, but that is not visible in this file.

## Notes
- The file has no module imports, because a tier without the shop carries it too. The `module` field lets a checkout without that module drop the entry instead of failing the check.
- Rows of staff and API keys are out of scope. A module copied from `notes` inherits a staff-only rule that no sweep covers.
- `GET /delivery/fulfillment-orders` and its `/summary` route appear in both `OWNED_LIST` and `NOT_AN_OWNED_ID` (as `#productId` entries). These are different keys, since the `#productId` entries are query ids.
- A new list must be added to `OWNED_LIST` with a sweep case, or to `NOT_A_LIST` with a reason.
