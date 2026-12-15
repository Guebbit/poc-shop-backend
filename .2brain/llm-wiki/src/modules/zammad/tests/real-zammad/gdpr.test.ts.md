---
source: src/modules/zammad/tests/real-zammad/gdpr.test.ts
source_sha256: 86fb8dcfee7a52355e8a66ec33e1eec55259462b0b49bd74646969f4beae1346
context_sha256: c1c9774695bdf485df8400cef3e21836b9c9a86a1d9d5385911ecc4e0bb34261
generated_at: 2026-12-14T15:14:04.088294+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/tests/real-zammad/gdpr.test.ts

## Purpose
Integration tests of the Zammad module's GDPR behaviour against a real, booted Zammad instance. They cover the export of a person's copy (Art. 15) and the retention pass (Art. 5(1)(e)). They also check the fact the retention rule depends on: `last_contact_at` moves on a customer's message but not on an internal note. See `docs/modules/zammad.md#retention`.

## Key elements
- **Suite setup**
  - `setupTestDb()` gives each case a fresh database.
  - `realZammad()` supplies the Zammad instance.
  - `integration = settingsFor(zammad, 'integration')` holds the adapter settings for the integration user, which is the token the module itself runs with.
  - `run` is a random 8-character suffix that keeps this run's email addresses and `requestRef`s apart from earlier runs on the same Zammad.
  - `beforeAll` calls `ensureTicketFields` with admin settings. This sets up the custom ticket fields and the last-contact setting.
  - `beforeEach` calls `markGroupsVerified(new Date())`, which leaves the marker that `zammad:setup` would leave. The erase hook and the retention check both rely on it.
  - `beforeEach` also calls `pointModuleAt(zammad)` and `registerAllModules()`.
  - `afterEach` calls `jest.restoreAllMocks()`.
- **`describe('the export of a person's copy')`**
  - One case creates a verified user and a ticket, then adds a customer article with an attachment, a public agent reply, and an internal note with an attachment. It calls `zammadService.collectPersonalData(personalDataSubjectOf(user))`.
    - The customer is found by verified email alone.
    - All articles are present.
    - The internal note has no `from` and no `attachments`.
    - The customer's file is returned with its size and base64 content.
  - The other case points `NODE_ZAMMAD_URL` at an unreachable port. It expects the whole export to reject with `ZammadRequestError` rather than return a partial answer.
- **`describe('the retention clock')`**
  - These cases use `lastContactOf` and `lastCustomerContactOf` with `pause(1100)` between steps.
  - They assert that an internal note leaves `last_contact_at` unchanged.
  - They assert that an agent's public reply leaves the customer's own last-contact value unchanged.
  - They assert that a customer message advances both.
- **`taskRows` / `tasksFor(type, id)`** count a ticket's or customer's Data Privacy tasks in Zammad. They page through `/data_privacy_tasks` at 100 rows per page and use `callZammad` with the integration settings.
- **`passAt(ms)`** runs `zammadService.reapRetention()` with `Date.now` mocked to `ms`, and restores the mock afterwards.
- **`describe('the retention pass')`**
  - One case creates old tickets (open, closed, spam, and one where the customer writes again later), a customer with no tickets, an agent, and young tickets and customers made after a computed cut-off.
  - It then runs the pass first with the real clock and then with the clock moved forward, checking with `findDataPrivacyTask` and `tasksFor`.
  - Step 1 expects no deletion tasks for this run's tickets under the real clock.
  - Step 2 expects a suspected-spam ticket to be due 31 days on.
  - The rest of this case is not covered here.

## Relationships
- `@modules/users` (`personalDataSubjectOf`) and `users/tests/factories` (`createUser`) build the data subject for the export tests. `users/services/personal-data-subject` is not imported directly by this file.
- `../../services` (the `zammadService` export) is the code under test; the tests call its `collectPersonalData` and `reapRetention`.
- `../../services/setup` (`ensureTicketFields`) prepares the Zammad fields in `beforeAll`.
- `../../repository` (`markGroupsVerified`) writes the setup marker to the database before each case.
- `../../client` provides `callZammad`, `createTicket`, `closeTicket` and `findDataPrivacyTask`, used to seed data and inspect tasks directly.
- `./support` provides the real-Zammad helpers: `realZammad`, `settingsFor`, `pointModuleAt`, `registerAllModules`, `addArticle`, `makeUser`, `pause`, `lastContactOf` and `lastCustomerContactOf`.
- `@tests/setup-test-db` provides `setupTestDb`, and `@tests/environment` provides `setEnvironment`, used to break the Zammad URL.

## Notes
- This file must run last. `jest.sequencer.zammad.js` orders it that way because the retention case files a deletion for every ticket older than its shifted clock, which includes every ticket the earlier files created.
- Zammad tickets cannot be aged through the API, so the retention pass is run with `Date.now` moved forward.
- The cut-off is placed between two moments of the same run, read from Zammad's own timestamps. Only tickets created before that moment count as old.
- The `pause(1100)` and `pause(1500)` calls are there so that Zammad's second-resolution timestamps differ between steps.
- The retention clock is last customer contact, not creation date. A ticket whose customer wrote again after the cut-off is meant to stay young.
- The `d` email suffix is used both in the clock test (`gdpr-${run}-d@example.com`) and in the retention test, with the same `requestRef`. The two use the same address within one run.
