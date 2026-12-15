---
source: scripts/ops/zammad-setup.ts
source_sha256: 2dcf7b392e2cf9453af746ca7d35185461eda362aa1cb7deaaf47ba6f8dd6e90
context_sha256: 8e5d4cec91741e2fe58fa5c61c631db73407c49a07284647ca1fba760efec252
generated_at: 2026-12-14T10:28:30.300008+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/ops/zammad-setup.ts

## Purpose
A manually run ops script (`npm run tool -- zammad:setup`) that prepares Zammad for the hand-over. It creates or updates the ticket fields the hand-over writes (`contact_category`, `reference`, `request_ref`, `sender_verified`, `account_link`), since Zammad drops fields it doesn't know. It also sets the retention-related Zammad setting and gives the integration role read access to every group. It is idempotent: a second run updates what exists and creates nothing.

## Key elements
- `main()` is the only function. It does the following:
  - Reads `ZAMMAD_ADMIN_TOKEN` from the environment and rejects with an error if it is unset.
  - Calls `startJob()` to open the database.
  - Calls `zammadService.setupTicketFields(adminToken)`.
  - Logs a summary with `created`, `updated`, `settingsChanged`, `roleGranted` and `restartNeeded` (true when any field was created).
- The last line calls `runScript(undefined, main, () => stopDatabase())`. `undefined` means no schedule, and the database is closed at the end.

## Relationships
- `scripts/run-script.ts`: `runScript` wraps `main`. Per the file's own comment, it never rejects.
- `src/modules/zammad/index.ts`: exports `zammadService`, whose `setupTicketFields` does the actual field, setting and role work. The script only passes the token and logs the report.
- `src/infrastructure/runtime/database.ts`: `startJob` opens the database and `stopDatabase` closes it.
- `src/infrastructure/runtime/mongoose-boot.ts`: imported for its side effect. It must load before any model so Mongoose defaults apply at schema build.
- `src/infrastructure/config/dotenv.ts`: imported for its side effect to load environment variables.
- `src/infrastructure/adapters/logger.ts`: exports `logger`, which is used to emit the result report.

## Notes
- `ZAMMAD_ADMIN_TOKEN` is an Admin user's token, used only for this run. It is deliberately not a `NODE_` variable: the app never reads it, and the runtime token lacks `admin.object`.
- Creating a field makes Zammad restart itself once.
- The setting `ticket_last_contact_behaviour = based_on_customer_reaction` is written only when Zammad holds another value.
- The role is `App integration`: `read` on every group, `create` on the intake group only. Grants are added only where missing.
- The run exits 1 if the role is missing or any group is still unreadable afterwards. A passing run writes the "groups verified" marker in the app's database that retention checks, so the script needs the app's database settings.
- Run it once when the module is turned on, and again when a category is added. Fields are built from the bundled `TaskCategory` enum.
- See `docs/modules/zammad.md#setup`.
