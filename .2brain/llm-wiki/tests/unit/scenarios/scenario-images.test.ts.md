---
source: tests/unit/scenarios/scenario-images.test.ts
source_sha256: 8f9400f7bf8a1af5df974c8b5232f90c0f2c23182fc4709236494a89dfba292b
context_sha256: 307ab094990487b02691404e3b57a8191b901728df3d7c050c03de878d5bac8b
generated_at: 2026-12-14T16:36:16.810758+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/scenario-images.test.ts

## Purpose
A Jest unit test that guards the integrity of every `imageUrl` in the demo seed dataset under `scenarios/`. Each URL must be a valid URL path (no backslashes), rooted at the static mount, pointing at a file that actually exists in `public/`, and located under `/images/seed/`. Without it, a bad value (for example one captured from `path.join()` on Windows) only surfaces as a 404 and "broken images" in the browser, since `express.static` serves these files.

## Key elements
- `SCENARIOS_ROOT` / `PUBLIC_ROOT`: paths to the `scenarios/` and `public/` folders. `PUBLIC_ROOT` is where a leading `/` in an `imageUrl` resolves.
- `RUNNER_FILES`: the set `apply.ts`, `run-server.ts` and `run-live.ts`. These files act on `require()` (they connect to or boot Mongo), so the scan skips them.
- `collectImageUrls()`: reads the directory synchronously and `require()`s each other `.ts` file. For every exported array it runs a deep recursive `walk` that collects `[label, url]` pairs for any string-valued `imageUrl` key. The walk reaches product snapshots embedded in orders. Labels look like `file.export[i].key`, so a failure names the offending row.
- `imageUrls`: the result of `collectImageUrls()`, computed once at module load.
- Test cases in `describe('seed row imageUrls')`:
  - a sanity check that the walk found at least 5 urls, or 0 if `scenarios/products.ts` is absent
  - no backslashes
  - starts with `/`
  - the file exists under `public/`
  - starts with `/images/seed/`

  Each test asserts that a list of offending labels equals `[]`.

## Relationships
The only graph neighbor is `tests/unit/scripts/mutation/ci/waves.test.ts`. Nothing in this file imports it or depends on it, so no real interaction is visible here. The file reads from the `scenarios/` and `public/` directories.

## Notes
- The scan depends on `scenarios/` files exporting their row arrays separately from the `seed*Collection` functions, so that importing them does not touch a database.
- `require` is used instead of `import()` so the list is available while Jest collects tests. It works because ts-jest runs the suite as CommonJS. An ESLint disable comment covers the `require`.
- The directory walk means new scenario domains are covered automatically, and deleted ones drop out of the sweep.
- Each rule is one assertion over all rows, not an `it.each` per row, to avoid hundreds of identical failures.
- `unit-layer-stays-database-free` (`.dependency-cruiser.cjs`) is the rule that keeps unit tests from touching a database. This is why runner files are excluded.
- `check.ts` is not excluded by name. It only exports functions, so the `Array.isArray` filter ignores it.
