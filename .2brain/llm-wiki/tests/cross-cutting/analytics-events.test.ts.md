---
source: tests/cross-cutting/analytics-events.test.ts
source_sha256: 846880ad56073a31e66fac734d16c9e96e395dc5764a5007331a8d74e7734382
context_sha256: d77041d204eb8b97ac1dd8cedd06475c56150f39d49f1f3541168f88612e0ec0
generated_at: 2026-12-14T15:21:37.126836+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/analytics-events.test.ts

## Purpose
A cross-module sweep test guarding the analytics event vocabulary. Every server-emitted name lands in a single Umami website, which counts per name, so a name claimed by two modules would produce indistinguishable rows. The file is described as the twin of `audit-actions.test.ts`.

## Key elements
- `listAnalyticsFiles()`: discovers every `src/modules/<name>/analytics.ts` by reading `MODULES_ROOT` and keeping entries where the file exists. Modules are discovered, not listed.
- `readEvents(file)`: dynamically imports the file and returns the first exported object whose members are all strings. The constant name varies per module (e.g. `accountAnalyticsEvents`, `cartAnalyticsEvents`), so it is found by shape. It returns `{}` if none is found. A module that fails to load fails the test rather than silently contributing nothing.
- Test suite `analytics event names across modules`, with three tests:
  - **Finds a vocabulary**: a canary check. It asserts that the modules directory is non-empty, that at least one `analytics.ts` exists, and that each one yields at least one event.
  - **No duplicate constant names**: collects any key claimed by more than one module and expects no collisions.
  - **No duplicate event strings**: collects any string value claimed by more than one module and expects no collisions. This is the collision that actually reaches Umami.

## Relationships
- Imports `MODULES_ROOT` from `@tests/paths` (`tests/support/paths.ts`) to locate the modules directory. This is its only graph neighbor.

## Notes
- The canary test exists so an empty result means "nothing declares names" and not "the sweep broke".
- Shape detection takes the first matching export. A module with several all-string objects exported from `analytics.ts` would only have one of them checked.
- Uses global `describe`, `it` and `expect`, with no import for them.
