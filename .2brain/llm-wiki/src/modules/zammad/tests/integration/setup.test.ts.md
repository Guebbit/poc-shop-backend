---
source: src/modules/zammad/tests/integration/setup.test.ts
source_sha256: e440c658d03dfab286abe834ea10d70015381ab7915ca1057d30f93afa185ee5
context_sha256: 3724b83cf81c43756b986a108c30060d924e78d713363d065ecc7de8e63caa13
generated_at: 2026-12-14T15:13:24.204465+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/tests/integration/setup.test.ts

## Purpose
Integration tests for `zammadService.setupTicketFields`, the `zammad:setup` routine. They run it against a stubbed Zammad that starts with no fields and check the following: ticket-field creation and update, when the migration is sent, the last-contact setting, and the integration role's group permissions.

## Key elements
- **`setupTestDb()`**: sets up the test database for the suite.
- **`zammad = useZammad({ fieldsExist: false })`**: gives each test a Zammad stub. It exposes `token`, `attributes`, `settings`, `roles`, `groups`, `requests`, `migrations()` and `ignoreRoleWrites()`.
- **`describe('setupTicketFields')`**: covers these cases:
  - A first run creates five fields (`account_link`, `contact_category`, `reference`, `request_ref`, `sender_verified`). `contact_category` is a select with one option per `TaskCategory`. One migration runs.
  - A second run is idempotent: it updates all five fields, creates none and sends no new migration.
  - The migration request is the last request sent, and it is sent only once.
  - `ticket_last_contact_behaviour` is set to `based_on_customer_reaction` when Zammad holds another value. If the value is already correct, no `PUT /settings/` is written.
  - The run rejects if Zammad does not list that setting.
  - A bad token is rejected with status 401.
- **`roleWrites()`**: helper that returns the `PUT /roles/9` requests the stub saw.
- **`describe('the integration role')`**: covers these cases:
  - The role gets `read` on every group, plus `create` and `change` on the intake group (Support). `groupsVerified()` then returns true.
  - A second run writes nothing, and a `full` grant counts as every access.
  - A failed later run (a new group the role cannot read) clears the verified marker.
  - A missing intake group (set through `NODE_ZAMMAD_GROUP`), a missing role, or a group still unreadable after the grant each make the run throw and leave no marker.

## Relationships
- `../../services` (`src/modules/zammad/services/index.ts`): provides `zammadService`, the code under test.
- `../../repository` (`src/modules/zammad/repository.ts`): `groupsVerified()` is used to check the persisted verified-groups marker.
- `../harness` (`src/modules/zammad/tests/harness.ts`): provides `useZammad`, the stub Zammad.
- `@types` (`src/types/index.ts`): provides `TaskCategory`, used to build the expected select options.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): provides `setupTestDb`.
- `@tests/environment` (`tests/support/environment.ts`): provides `setEnvironment`, used to override `NODE_ZAMMAD_GROUP`.

## Notes
- The migration restarts Zammad, so the tests require it to be sent last and only when a field was created.
- The role is identified as `/roles/9` ("App integration"), and groups 1 (Support) and 2 (Billing) come from the stub's defaults.
- The role tests are fail-closed: any failure must leave `groupsVerified()` false.
