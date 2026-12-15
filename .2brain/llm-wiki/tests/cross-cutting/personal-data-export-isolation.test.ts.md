---
source: tests/cross-cutting/personal-data-export-isolation.test.ts
source_sha256: e666cfb19228ec829fd6bde8dbbc592e65f470ea279fe4defe55f32f44ebf5c3
context_sha256: 033634c1ceed9b0f5fffcd72cb835083e5c8bb0e2044702f3e4311be259079be
generated_at: 2026-12-14T15:27:52.659318+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/personal-data-export-isolation.test.ts

## Purpose
A cross-module test that checks one account's personal-data export contains only that account's rows. It seeds two accounts (A and B) with a row in every export section that has a seeder, downloads A's export, and asserts nothing of B's appears in it. It exists so that a module adding an export section must also add a seeder, or state why it has none.

## Key elements
- **`NOT_SEEDED`**: map of export section name to the reason it has no seeder (e.g. staff-only data, data that hangs on an order, the export request itself). Typed `as const satisfies Record<string, string>`. The comment frames each entry as a decision not to prove a section, not a way to silence the completeness check.
- **`exportedSections`**: every `section` from `personalData` across `enabledModules`, skipping modules whose `personalData` is `'none'`.
- **Completeness test**: loads contributions via `loadContributions()` and asserts three things:
  - every exported section is either seeded or listed in `NOT_SEEDED`;
  - every `NOT_SEEDED` key is an actually exported section;
  - every seeded section is actually exported.
- **Absent + canary test**: authenticates a `user` (A) and a `customer` role (B), and seeds both worlds with `seedWorld` using the keys of spec-world entries tagged with an exported `personalData` section. It then downloads A's export with `requestAndDownloadExport`, flattens it with `textOf`, and checks that:
  - none of B's user id, email, or seeded markers (lower-cased) appear anywhere in the text (absent);
  - each seeded section in A's export contains A's own marker for that entry, so an empty section cannot pass (canary).
- **`afterEach`**: waits for `settleInlineExports()`, then runs `emptyFileSandbox`, since exports are built in the background and written to the sandbox.

## Relationships
- `src/modules.ts`: provides `enabledModules`, the source of the exported section list.
- `src/modules/account/services/export.ts`: supplies `settleInlineExports` to wait for background export builds.
- `tests/support/spec-world.ts`: supplies `loadContributions` (entries tagged with `personalData`) and `seedWorld` (per-account seed data).
- `tests/support/account-export.ts`: `requestAndDownloadExport` requests and downloads the export with A's bearer token.
- `tests/support/http.ts`: `authenticateAs` / `authenticateAsRole` create the two accounts.
- `tests/support/erasure-sweep.ts`: `textOf` turns export data into searchable text.
- `tests/support/file-sandbox.ts`: `emptyFileSandbox` cleans up exported files.
- `tests/support/setup-test-db.ts`: `setupTestDb()` prepares the test database.
- `tests/support/contract.ts`: imported for its side effects only.

## Notes
- Marker matching is case-insensitive: both the export text and the markers are compared lower-cased.
- B's order-linked sections (`orderTimeline`, `purchaseHold`, `invoicing`, `shipments`) have no seeders. They are covered by searching the whole export for B's order ids.
- The module doc links to `docs/understand/defences/authorization.md#object-level-whose-row-is-it`.
