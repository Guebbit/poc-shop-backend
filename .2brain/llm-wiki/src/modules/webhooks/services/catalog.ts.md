---
source: src/modules/webhooks/services/catalog.ts
source_sha256: 609a0bd7ad096ac1cedd843edbbad8c54705bf8991c5b077eac4c6e058282287
context_sha256: 567e742874e32ff698011d64e902c864521c007b8fc16eefc0f08c3ef81dec50
generated_at: 2026-12-14T14:56:27.070991+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/services/catalog.ts

## Purpose
Builds and serves the public webhook event catalogue. Events are read from each registered module's `asyncapi.webhooks.yaml` fragment, the same files the public AsyncAPI contract is bundled from (`npm run contracts:bundle`). `GET /webhooks/events`, the subscribe check and the contract therefore stay in sync. Modules that are not registered contribute nothing.

## Key elements
- `registerWebhookCatalog(moduleNames)`: fills the module-level `catalogue` by reading each registered module's fragment. It is called once from `onRegistered`, so requests never touch the disk.
- `listWebhookEventCatalog(caller)`: returns every event as a `WebhookEventCatalogEntry` (`name`, `description`, `actions.subscribe`). `subscribe` is true if the caller may receive that event.
- `unknownEventTypes(eventTypes)`: returns the filter names that are not in the catalogue, deduplicated and in request order. `*` (`ALL_EVENTS`) is always accepted.
- `unreadableEventTypes(eventTypes, caller)`: returns the catalogue events in the filter that the caller may not read, in catalogue order. `*` expands to every event. Unknown names are skipped, because they are handled as a 422 elsewhere.
- `eventsOf(moduleName)` (private): reads `src/modules/<moduleName>/asyncapi.webhooks.yaml`. It returns `[]` if the file is missing, and otherwise maps `channels` to catalogue events.
- `assertReadRule` (private): validates each channel's `x-read-rule` at boot.
- `mayRead` (private): an event is readable if its rule is `public` or the caller's `heldRules` contains the event's read rule.

## Relationships
- `@kernel/permissions`: `findRule` resolves and validates declared rule ids, and `PermissionRuleId` types them.
- `@kernel/ability`: `heldRules(caller)` supplies the rules the caller holds.
- `../domain`: provides `ALL_EVENTS` (the `*` wildcard).
- `@types`: provides `Caller`, `WebhookEventCatalogEntry` and `WebhookEventName`.
- Tests: `src/modules/webhooks/tests/unit/catalog.test.ts`, plus the integration tests `event-read-rule`, `public-event` and `subscription-lifecycle`.
- The sibling services (`subscriptions.ts`, `actions.ts`, `deliveries.ts`) are graph neighbors. The file itself shows only the exported functions that a subscribe or validation flow would call; it does not show who calls them.

## Notes
- Each event needs an `x-read-rule` of either `public` or a declared rule with `scope === 'tenant'` and no `conditions`. Anything else makes `assertReadRule` throw at boot. The check on the caller is literal (`heldRules`), so an own-rows rule such as `read:Note` would pass for every holder and gate nothing.
- A subscription is treated like an API key, a standing hand-off of an event stream to a machine, so the caller may subscribe only to events they hold the rule for (compare `api-keys` `isMintable`).
- The catalogue is empty until `registerWebhookCatalog` runs. Before that, every filter name counts as unknown.
- Channel keys are cast to `WebhookEventName`. The enum is generated from the same keys at bundle time, so the compiler cannot verify the cast.
- Fragments are parsed with `yaml.parse`, and the module's folder name must equal its registry name (`AppModule.name`).
