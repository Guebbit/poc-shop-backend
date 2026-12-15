---
source: tests/unit/scripts/security/zammad-exposure.test.ts
source_sha256: b2ae315bdf584676338860546441c0eb7d36ae7dbcbabbc31fd27e4a99851c0d
context_sha256: 61fba549cecadc423cd7df19cb3eaf4fe95f315011d0753784854f9d65f4dce6
generated_at: 2026-12-14T16:50:49.442794+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/security/zammad-exposure.test.ts

## Purpose
Jest unit tests for `scripts/security/zammad-exposure.ts`, a script that checks whether the Zammad version pinned in the production compose file is affected by published GitHub security advisories. The tests cover reading the pin, matching version ranges, paginating advisories, and fetching a page over HTTP.

## Key elements
- **Fixture helpers**
  - `advisory(id, ...ranges)` builds a GitHub-shaped advisory with one vulnerability per range. `null` means no published range.
  - `composeLine(tag)` builds an `x-zammad-image` line with a sha256 digest.
  - `xp9w(patched)` models GHSA-xp9w-hhf3-vfxx, whose range is a plain list (`7.0.2, 7.1.0`) with patches `7.0.3, 7.1.1`.
  - `listed(id, range, patched)` builds an advisory with its own range and patched versions.
  - `ids(list)` maps advisories to GHSA ids for assertions.
- **`readZammadPin`**
  - Strips the build suffix (`7.2.3-0017` → `7.2.3`).
  - Accepts the same pin repeated on several services.
  - Throws (`found 0` / `found 2`) when there is no pin or when two different versions are pinned.
- **`findExposure`** returns `{ exposed, unreadable }`. Tests cover:
  - Bounded ranges whose bounds carry a build suffix.
  - The patched version itself being clear.
  - Ranges that end below the pin, or sit on another release line.
  - The `<=`, `=` and bare-version forms.
  - Two-part versions read as `.0`.
  - An advisory with several vulnerabilities, where any one covering the pin flags it.
  - Unparseable or `null` ranges, and advisories with no vulnerabilities, landing in `unreadable`.
  - A matching entry winning over an unreadable one.
- **"a plain list of affected versions"** (nested in `findExposure`)
  - A pin that is listed is exposed.
  - A pin past the patch of its own line is cleared.
  - Ambiguous cases go to `unreadable` instead of being cleared. These are a missing or odd patch list, a list mixing an operator with a version, a non-full version entry, a line not covered by the patches, and patches below a listed version.
- **`checkZammadAdvisories(fetchPage, composeText)`**
  - Follows `next` links until there are none.
  - Returns `pin` and `exposed`.
  - Rejects on a never-ending cursor ("after 50 pages").
  - Rejects on a non-list body.
- **`fetchPage`**
  - Rejects on a non-2xx status ("GitHub answered 403").
  - Parses `rel="next"` out of a multi-entry `Link` header.
  - Returns `next: undefined` when there is no `Link` header.

## Relationships
- Imports `checkZammadAdvisories`, `fetchPage`, `findExposure`, `readZammadPin` and the types `AdvisoryPage` and `ZammadAdvisory` from `scripts/security/zammad-exposure.ts`. That script is the only module under test.
- None of the other listed neighbors (job store, cart, inventory, invoicing, notes, notifications, returns, concurrency tests) are imported or exercised here.

## Notes
- `fetchPage` tests spy on `globalThis.fetch` with `jest.spyOn` and reset it in `afterEach`, so no real network calls are made.
- The design is conservative. When a range cannot be interpreted with confidence, it is reported as `unreadable` instead of being skipped or treated as safe.
