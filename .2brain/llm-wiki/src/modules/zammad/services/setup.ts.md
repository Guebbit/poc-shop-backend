---
source: src/modules/zammad/services/setup.ts
source_sha256: 306f2f044316f7b0fa2b764dbb14b4e8b5eb431e83cda93f1aef289e15439b84
context_sha256: 1d7eb529f3ab6f3a1f6e169db420fb4d74a54369d9ee13998b93f5920c6d0685
generated_at: 2026-12-14T15:10:33.549750+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/services/setup.ts

## Purpose
Implements the `zammad:setup` task. It idempotently creates or updates the ticket fields this app needs in Zammad, because Zammad silently drops fields it does not know. It also sets the system setting that retention's "last contact" clock depends on, and grants the integration role group access. A technician runs it once with an ADMIN token that is used only for that run. The runtime token has no `admin.object` permission and does not need it.

## Key elements
- `setupTicketFields(adminToken)` is the entry point. It reads `zammadSettings()` and rejects if `NODE_ZAMMAD_URL` is unset. It clears the groups-verified marker first, then runs `ensureTicketFields` with the admin token swapped in. The tail of the function is cut off in the source I was given, so what it does after the run (presumably marking groups verified) is not documented here.
- `ensureTicketFields(settings)` does the work, in this order:
  1. It lists `/object_manager_attributes`.
  2. For each field spec, it PUTs if a `Ticket` attribute of that name exists and POSTs otherwise. Writes are sequential.
  3. It calls `ensureLastContactSetting`.
  4. It calls `ensureIntegrationRole`.
  5. It POSTs `/object_manager_attributes_execute_migrations` only if a field was created.
- `fieldSpecs()` defines five fields:
  - `contact_category`: a select whose options are built from every `TaskCategory` value, so it cannot drift from the code.
  - `reference`: text input, max length 120.
  - `request_ref`: text input, max length 64.
  - `sender_verified`: boolean.
  - `account_link`: url input, max length 250.
- `ensureLastContactSetting` sets `ticket_last_contact_behaviour` to `based_on_customer_reaction`. It writes only if the current value differs and throws if Zammad does not list the setting.
- `ensureIntegrationRole` finds the role named `App integration` and the intake group named by `settings.group`. It adds `read` on every group, plus `create` and `change` on the intake group only. A held `full` counts as every access word. After any change it re-reads the role and throws if any group is still unreadable.
- `SetupReport` has `created`, `updated`, `settingsChanged` and `roleGranted`. `roleGranted` entries look like `<group>: +<access>`.

## Relationships
- `src/modules/zammad/client.ts`: `callZammad` makes every HTTP call. Responses are validated with zod schemas defined in this file.
- `src/modules/zammad/config.ts`: `zammadSettings()` and the `ZammadSettings` type supply the URL, group and token.
- `src/modules/zammad/repository.ts`: `clearGroupsVerified` and `markGroupsVerified` are imported. `clearGroupsVerified` is used at the start of a run.
- `src/types/index.ts`: `TaskCategory` provides the select options.
- `src/modules/zammad/services/index.ts`, `src/modules/zammad/tests/real-zammad/gdpr.test.ts` and `src/modules/zammad/tests/real-zammad/journeys.test.ts` are graph neighbors. Their interactions are not visible in this file, so I don't describe them.

## Notes
- Creating a field makes Zammad restart itself (`auto_shutdown`). Changing a select's options later needs no migration or restart.
- The migration call is deliberately last. It restarts Zammad's Puma server, so any call after it could race the restart and get a 502.
- Setup fails closed. The old groups-verified marker is cleared before the run, so a failed run (for example a new group the role cannot read) leaves no marker. The code comments say only a passing run leaves the marker retention asks for.
- Zammad's default last-contact behaviour (`check_if_agent_already_replied`) ignores a customer's second message. The `based_on_customer_reaction` value moves the clock on every customer message and not on internal notes.
- The role must already exist and belong to the integration user. The installer creates it (`docs/modules/zammad.md#setup`, step 5).
- The role gets `change` on the intake group because closing and tagging a spam ticket after creation returns 403 without it.
