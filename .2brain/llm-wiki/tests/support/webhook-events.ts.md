---
source: tests/support/webhook-events.ts
source_sha256: d71ff06aab9dc93011275cf6a860c5c8a3ab96fe53f24267f7e286755adc4789
context_sha256: 41f1e0cc640a7283223d4fe5066b1239cba8494882bbe2c7a722459811c25f55
generated_at: 2026-12-14T16:08:01.350589+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/webhook-events.ts

## Purpose
Test helper that computes the set of webhook events the codebase declares, by reading each module's `asyncapi.webhooks.yaml` fragment directly. Tests derive their expected events from it rather than hardcoding names, so removing a module removes its events from the expectation just as it does from the contract.

## Key elements
- `declaredWebhookEvents(moduleNames?)` — the only export. For each named module it reads `<MODULES_ROOT>/<module>/asyncapi.webhooks.yaml`, skips modules without that file, parses the YAML, and collects the keys of its `channels` object. It returns the channel names as a sorted array. `moduleNames` defaults to every module folder in the checkout.
- `fragmentOf(moduleName)` — private; builds the fragment path for a module.
- `deployedModules()` — private; lists the directory names under `MODULES_ROOT`.

## Relationships
- Imports `MODULES_ROOT` from `tests/support/paths.ts` to locate the modules folder.
- Uses relative imports only and never loads the app, like `paths.ts`.
- Neighbors in the graph that consume it: `webhooks.contract.test.ts`, `catalog.test.ts`, `webhook-event-producers-core.test.ts`, `webhook-event-producers.test.ts` and `waves.test.ts`. Those are expected to compare against its output, though the file itself doesn't show how each one uses it.

## Notes
- A missing fragment file is silently ignored, as is a fragment with no `channels` key (treated as empty).
- A module name that doesn't exist is also skipped, since the check is only `existsSync` on the fragment path.
- With no argument, every directory under `MODULES_ROOT` is scanned. Non-directory entries are filtered out.
- Results are not de-duplicated. If two modules declare the same channel, it appears twice.
- It uses `toSorted()`, which requires a runtime that supports it (Node 20+).
