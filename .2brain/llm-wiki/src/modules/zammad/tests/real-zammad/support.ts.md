---
source: src/modules/zammad/tests/real-zammad/support.ts
source_sha256: 3ffd6faa9b42303a06ef702259206755c970aa92675b077ab397edb9c06356bc
context_sha256: b54e7ccc1ac7e910c22702f2ccb2ad9fc9afe6443b8a8f36dee5b0e0a98866ed
generated_at: 2026-12-14T15:14:35.682186+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/tests/real-zammad/support.ts

## Purpose
Shared helpers for the three real-Zammad test suites (adapter contract, GDPR, journeys). It locates the booted Zammad instance, provides a typed wrapper for calls only the suites make (admin setup, articles with file attachments, a watching agent's online notifications), and configures the environment so the module points at that instance.

## Key elements
- `realZammad()`: reads `NODE_TEST_ZAMMAD_URL`, `NODE_TEST_ZAMMAD_TOKEN` and `NODE_TEST_ZAMMAD_ADMIN_TOKEN` (throws if unset) and returns a `RealZammad` (`url`, `token`, `adminToken`, `group`). The group comes from `NODE_TEST_ZAMMAD_GROUP`, default `Users`.
- `settingsFor(zammad, 'integration' | 'admin')`: builds a `ZammadSettings` object using the chosen token.
- `pointModuleAt(zammad)`: calls `setEnvironment` with `NODE_ZAMMAD_URL`, `NODE_ZAMMAD_API_TOKEN`, `NODE_ZAMMAD_GROUP` and `NODE_SUPPORT_EMAIL`.
- `registerAllModules()`: resets domain events, then runs `registerModules(enabledModules)` so the hand-over port and erasure hook are installed.
- `makeUser(zammad, email, role)`: creates a Customer or Agent via the admin token and returns its id.
- `statusOf(promise)`: returns 200 on success, or the `ZammadRequestError` status, or `undefined` for other errors.
- `readTicket` / `TicketRead`: reads a ticket (`?expand=true`) with the integration token, validated by a zod schema.
- `lastContactOf` / `lastCustomerContactOf`: return `last_contact_at` and `last_contact_customer_at`, the clocks the retention pass reads.
- `addArticle(zammad, ticketId, input)`: posts a `ticket_articles` entry. Customer articles are type `web` and Agent articles are type `note`. Files are sent as base64 `attachments`.
- `makeWatcher`: creates a throwaway Agent with `full` access to group id 1 and a known password.
- `notificationsOf`: counts the watcher's online notifications via a direct `fetch` with Basic auth.
- `notificationsSettled`: polls `notificationsOf` until the count is unchanged for `quietMs` (default 5000).
- `pause(ms)`: a timer-based sleep.
- Types: `RealZammad`, `FileUpload`, `ArticleInput`, `Watcher`, `TicketRead`.

## Relationships
- Uses `callZammad` and `ZammadRequestError` from `src/modules/zammad/client.ts` for most API calls. It takes the `ZammadSettings` type from `config.ts`.
- Uses `setEnvironment` from `tests/support/environment.ts`, `resetDomainEvents` from `src/kernel/events.ts`, and `registerModules` from `src/kernel/registry.ts`.
- Imports `enabledModules` from `src/modules.ts`.
- Consumed by the sibling suites `adapter.contract.test.ts`, `gdpr.test.ts` and `journeys.test.ts`.

## Notes
- A missing environment variable fails the run rather than skipping it, because a skipped contract suite reads as a green one.
- `makeWatcher` hardcodes group id `1` as the stock `Users` group, which may not match a custom `NODE_TEST_ZAMMAD_GROUP`.
- `notificationsOf` bypasses `callZammad` and uses Basic auth, because a token cannot read another user's notifications.
- Notifications are produced by a background job. Use `notificationsSettled` rather than reading right after a create, and `pause` for other background effects.
- `statusOf` is intentionally loose, since Zammad answers a missing attachment with 500 but a missing ticket or user with 404. The suites check "not 200" and never one specific refusal.
- An agent's public reply moves `last_contact_at` but not `last_contact_customer_at`.
