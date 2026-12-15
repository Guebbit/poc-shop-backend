---
source: tests/support/list-sweep.ts
source_sha256: 04bf86f907f9766e2ba0db65ea76878bdc63d8c1a3744a6998270fed656ed649
context_sha256: db9dcb28977f04ce8e8e38b87304a81e13f3aec18e8b5bea63c1a739d265baef
generated_at: 2026-12-14T16:02:24.871804+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/list-sweep.ts

## Purpose
Shared machinery for the ownership sweeps over lists and "all of mine" writes. For a given route it reads customer A's list while customer B's rows sit in the same collection, and reports any sign of B's data leaking into A's view. It also checks that a write with no id in its path leaves B's rows untouched. Cases return plain problem strings instead of asserting, so callers decide how to report them.

## Key elements
- `Account` – a logged-in customer: the stored `user` (`UserDocument`) and the `bearer` Authorization header value.
- `Params` – query values (GET) or body values (POST) added to a plain list read.
- `ListCase` – describes one list route:
  - `key` (the `OWNED_LIST` key), `seed`, `read`.
  - Optional `rows`, which defaults to `body.items`.
  - Optional flags `paged`, `count` and `movesWithOwnRows`.
  - Optional `filters`, which supplies extra reads using values only B's account has.
- `world(key)` – turns a spec-world entry into a `seed` function by calling `seedWorld(owner, '', [key])`. The seeded id is the marker.
- `reader(method, path)` – builds a `read` function. GET puts `params` in the query string. POST (`… /search`) sends them as the body.
- `judgeList(one, own, other)` – runs the list case and returns an array of problems. The steps are:
  - Seed two of A's rows and read A's list.
  - Seed one of B's rows and read A's list again.
  - Check that A's markers are present, that B's marker is absent, and that A's row count did not move.
  - If `paged`, check `meta.totalItems` and that page size 1 gives `totalPages` equal to A's row count, with B's marker not on the first page.
  - Run each filter from `filters` and check that B's marker does not appear.
  - For `count` cases, compare the whole answer before and after B's row is added. If `movesWithOwnRows` is set, also require that A's own rows change the answer.
- `WriteCase` – describes a write: `seed`, `act` and `watch`.
- `judgeWrite(one, own, other)` – seeds A and B rows and snapshots what B reads. A then acts, and the snapshot is compared with a fresh read of what B sees. It also reports an A write status of 300 or above, and a B marker missing from the watched output.

## Relationships
- `./http` provides `api()`, which `reader` uses to issue supertest requests.
- `./spec-world` provides `seedWorld`, which `world` wraps. This is how list and write seeding reuses the spec-world fixtures.
- `@modules/users` provides the `UserDocument` type used by `Account` and the seeders.
- The ownership contract tests (`tests/contract/ownership-contract.test.ts` and `ownership-shop.contract.test.ts`) are the expected consumers of `ListCase`, `WriteCase`, `judgeList` and `judgeWrite`. Their code is not shown here.

## Notes
- Markers are the random ids the seeder returns per run, so they cannot collide with fixtures. Matching is a substring search over the JSON-stringified response.
- `judgeList` returns early if A's own read after seeding is not 200. For `count` cases it returns before the marker, paging and filter checks.
- Filtered reads that do not return 200 are reported as problems. A refused filter would show no rows and would otherwise pass as "none of B's".
- `rowsOf` throws a `TypeError` naming the case when the answer holds no array of rows.
- `judgeWrite` requires B's marker to be present in what B reads. Two identical error bodies would otherwise compare equal.
