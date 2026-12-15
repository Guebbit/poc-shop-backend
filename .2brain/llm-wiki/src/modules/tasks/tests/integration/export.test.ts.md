---
source: src/modules/tasks/tests/integration/export.test.ts
source_sha256: 40df8b7e9bb34c2a60a663dbc4f8a17a061eea4d54446457f68d7567ef9a7eb7
context_sha256: e2895e0ab8e8e18116a3ae324c568f8a023a6ad38479884cca9ac8496204e6c0
generated_at: 2026-12-14T14:28:32.449534+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/integration/export.test.ts

## Purpose
Integration tests for the tasks module's contribution to a personal-data export. They check which tasks a person owns (by account id, or by address only once the account has proven that address), and what fields are exposed. The proof requirement exists so that signing up with a stranger's address can't be used to export that stranger's messages (GDPR Art. 12(6)).

## Key elements
- `collect` / `collectSystem`: the two entries of `tasksModule.personalData`, the first for the tasks section and the second for the `systemTasks` section. The tests call them directly, the way the `account` module reaches them.
- `subject(emailVerified)`: builds the export subject (`userId`, `victim@example.com`, and the given verified flag).
- `fileTask(email, subjectId?, message)`: creates a task through `taskService.create`, optionally as a signed-in account.
- `exportedMessages(emailVerified)`: collects the tasks section and returns the sorted `message` values.
- `aboutAccount()`: creates a system task directly with `taskRepository.create`. It has a `subjectId`, an assignee, a note with an `authorId`, a link, and an `openKey`.
- `admin`: a staff caller from `callerContextAs('admin')`, used to resolve tasks and add notes.
- `ACCOUNT_ID` / `OTHER_ACCOUNT_ID`: fixed ObjectId strings, the second used to show that the id match is exact.

### Covered behavior
- **Tasks section**
  - Includes tasks filed under the address, but only when the email is verified. This includes tasks filed anonymously before the account existed.
  - Includes tasks filed while signed in with a different typed address, whether or not the email is verified.
  - Excludes other accounts' and other addresses' tasks.
  - Always returns an array, empty if there are no tasks.
  - Exports `category` and `reference`.
  - Exports `status`, `respondedAt`, and each note's `body` and `at`, but not the note's `authorId`.
- **`systemTasks` section**
  - Exports `kind`, `link` and notes (`body`).
  - Omits `assigneeId`, `openKey` and any `authorId`.
  - Is empty, never absent, and leaves out other accounts' tasks.

## Relationships
- `src/modules/tasks/module.ts`: supplies the `personalData` manifest whose `collect` functions are under test.
- `src/modules/tasks/services/index.ts`: exports `taskService`, which the tests use to create tasks, resolve them and add notes.
- `src/modules/tasks/repository.ts`: exports `taskRepository`, which the tests use to insert system tasks directly.
- `src/types/index.ts`: provides the `TaskKind`, `TaskLinkType` and `TaskSource` enums.
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called at the top of the file to provide the test database.
- `tests/support/callers.ts`: `callerContextAs` supplies the admin caller.

## Notes
- The test depends on the order of the `personalData` array: index 0 is the tasks section and index 1 is the `systemTasks` section.
- Both sections must return `[]` rather than nothing when there are no tasks.
- Staff identifiers and the dedup key (`openKey`) must never leak into an export.
