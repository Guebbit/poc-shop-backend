---
source: tests/unit/scripts/security/zammad-exposure.test.ts
source_sha256: 24660f8ee01a2f84a89c0014bdede57234e37eab48a140cbd33ffdf675372c51
context_sha256: 61fba549cecadc423cd7df19cb3eaf4fe95f315011d0753784854f9d65f4dce6
generated_at: 2026-12-19T12:50:53.673830+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/security/zammad-exposure.test.ts

## Purpose
Unit tests for `scripts/security/zammad-exposure.ts`, which checks the Zammad version pinned in the compose file against GitHub security advisories. The tests cover reading the pin, matching version ranges, paging through advisories, and the HTTP fetch wrapper.

## Key elements
- **Fixture helpers**
  - `advisory(id, ...ranges)` builds a `ZammadAdvisory` with one vulnerability per range. A `null` range means the advisory published no range.
  - `composeLine(tag)` builds an `image: ghcr.io/zammad/zammad:<tag>@sha256:…` line.
  - `xp9w(patched?)` models GHSA-xp9w-hhf3-vfxx: a plain list of affected versions (`7.0.2, 7.1.0`) with patches `7.0.3, 7.1.1`.
  - `listed(id, range, patched)` builds an advisory with a version list and its own patched versions.
  - `ids(list)` maps an advisory list to GHSA ids for readable assertions.
- **`readZammadPin` tests**
  - The build suffix is stripped (`7.2.3-0017` becomes `7.2.3`).
  - The same pin on several services is accepted.
  - Zero pins, or two different pins, throw. The errors match `found 0` and `found 2`.
- **`findExposure` tests** return `{ exposed, unreadable }`.
  - Bounded ranges, including bounds with a build suffix.
  - The patched version itself is not flagged.
  - Ranges that end below the pin, or sit on another release line, are not flagged.
  - The `<=`, `=` and bare-version forms, and two-part versions read as `.0`.
  - An advisory is exposed if any one of its vulnerabilities covers the pin.
  - Unparseable ranges, null ranges and advisories with no vulnerabilities go to `unreadable`.
  - A matching entry wins over an unreadable one.
- **"A plain list of affected versions" sub-suite**
  - A listed pin is exposed.
  - A pin past its own line's patch is cleared even if unlisted.
  - Ambiguous cases go to `unreadable`: missing or odd patches, mixed operator and version lists, a non-full version such as `7.1`, a line the patches don't cover, and patches below a listed version.
- **`checkZammadAdvisories` tests**
  - It follows `next` links with an injected `fetchPage` mock.
  - It reports `pin` and `exposed`.
  - It rejects an endless cursor with an error matching `after 50 pages`.
  - It rejects a body that is not an advisory list.
- **`fetchPage` tests** spy on `globalThis.fetch`.
  - A non-2xx response rejects with `GitHub answered <status>`.
  - The `rel="next"` URL is extracted from a multi-entry `Link` header.
  - A missing `Link` header gives `next: undefined`.

## Relationships
- Its only real dependency is `scripts/security/zammad-exposure.ts`. The tests import `checkZammadAdvisories`, `fetchPage`, `findExposure`, `readZammadPin` and the `AdvisoryPage` and `ZammadAdvisory` types from it.
- The other listed graph neighbors (job store, cart, inventory, invoicing, notes, notifications, returns, concurrency tests) are not imported or referenced in this file.

## Notes
- `fetchPage` is tested against a `jest.spyOn(globalThis, 'fetch')` spy that is reset in `afterEach`. No real network calls are made.
- Inside the `checkZammadAdvisories` test, a local `fetchPage` mock shadows the imported `fetchPage`.
- Version-list ranges are matched by exact listing. A pin that is not listed is cleared only when it is past a patch on its own line. Anything else is reported as `unreadable` rather than silently passed.
