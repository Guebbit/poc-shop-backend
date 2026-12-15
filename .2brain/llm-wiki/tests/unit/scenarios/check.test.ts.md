---
source: tests/unit/scenarios/check.test.ts
source_sha256: 72afa6de5486040064d894a75b28a8a41a54daae102630295d2ac8af509bd985
context_sha256: 6e7e083c1d217aafdcb27b8b47899cafaf1a4a62e97d923cac3cf98f0579322b
generated_at: 2026-12-14T16:34:24.020515+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/check.test.ts

## Purpose
Unit tests for `scenarios/check.ts`, the comparison that checks each module's declared `scenario.shop` guarantees against the subject map a built scenario offers. No database is involved: the checker only compares two lists, so these tests feed it hand-made subject maps. Whether the real `shop` scenario meets the real declarations is covered separately by `tests/integration/scenarios/shop.test.ts`.

## Key elements
- `declaredForShop` — every guarantee name declared under `scenario.shop` by the `enabledModules`. It is read from the modules, not hard-coded.
- `satisfyingSubjects` — a subject map with one entry per declared guarantee, each mapped to a stand-in id string.
- `describe('findUnmetGuarantees')` — four cases:
  - An empty map reports one problem per declared guarantee, each message containing the guarantee name.
  - A satisfying map returns `[]`.
  - An extra subject that no module declares (`ghost.leftBehind`) yields exactly `['ghost.leftBehind is a subject no enabled module declares']`.
  - A scenario no module declares anything for (`'blank'`) with an empty map returns `[]`.
- `describe('assertScenarioGuarantees')` — two cases:
  - It throws an error matching `/\[scenario-check\] shop guarantees not met/` when given an undeclared name.
  - It does not throw for a satisfying map.

## Relationships
- `scenarios/check.ts` (imported as `@scenarios/check`) — the code under test. The file imports `findUnmetGuarantees` and `assertScenarioGuarantees` from it.
- `src/modules.ts` — supplies `enabledModules`, whose `scenario?.shop` declarations are used to build the expected guarantee list and the satisfying map.

## Notes
- The "throws" test uses an undeclared name so that it fails whatever the deployed modules declare. It does not depend on the shop's own guarantees being present.
- Because the expected values come from `enabledModules`, the tests adapt to whichever modules are enabled. If no module declares a `shop` guarantee, the "reports every declared guarantee" case checks nothing.
