---
source: src/modules/tasks/tests/integration/ownership.test.ts
source_sha256: f7b5637fdb18e4c45d86f6167b99b0cb5783dfbab52192ccda37007d6a9058ff
context_sha256: fd34b80bb49473b4aa7a8389c62dc8482c6a8d03973ba2341056aab04a4a5223
generated_at: 2026-12-14T14:29:28.149497+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/integration/ownership.test.ts

## Purpose
Integration tests for task ownership in the tasks module. They check that `POST /tasks` records the signed-in sender's account as `subjectId`. They also check that the tasks module's personal-data erase hook removes exactly the set of tasks that its export (`collect`) lists, and that erasure behaves correctly for system tasks about a person.

## Key elements
- `collect` / `erase`: taken from `tasksModule.personalData[0]`, the same way other modules reach them. `erase` wraps the hook and throws if the tasks section declares none.
- `ACCOUNT_ID` / `OTHER_ACCOUNT_ID`: fixed ObjectId strings for the account under test and a bystander account.
- `subject(emailVerified)`: builds the erasure subject (`userId`, `email: victim@example.com`, `emailVerified`).
- `fileTask(email, message, subjectId?)`: creates a task through `taskService.create`.
- `storedMessages()`: returns all stored task messages, sorted, via `taskRepository.findAll`.
- `systemTask(link, extra)`: creates a `TaskSource.system` / `export_failed` task directly through the repository.
- `describe('POST /tasks records who sent it')`: three cases.
  - A signed-in sender gets `subjectId` set and a 202 response.
  - An anonymous sender has no `subjectId`.
  - A bad bearer token gets 401 and nothing is stored.
- `describe('erasing the system tasks about a person')`: two cases.
  - A task linked to the account (`TaskLinkType.user`) is deleted.
  - An erased staff member is cleared as `assigneeId` and as a note's `authorId`. The note body is kept.
- `describe('erasing a person's tasks')`: six cases.
  - Tasks filed signed in are deleted, even under another email and with an unverified account.
  - Tasks sent under a verified address are deleted, including ones filed before the account existed.
  - Unrelated addresses, other accounts, and an unverified account's address-only match are kept.
  - Open and spam tasks are deleted alike.
  - The erase rolls back with the transaction.
  - The erase removes exactly what `collect` exports.

## Relationships
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called at top level to prepare the test database.
- `tests/support/http.ts` and `tests/support/api.ts`: `api()` issues HTTP requests and `authenticateAs('user')` supplies a bearer token and user. The imports use the `@tests/*` aliases.
- `src/modules/tasks/module.ts`: its `personalData` manifest is the source of `collect` and `erase`.
- `src/kernel/registry.ts`: supplies the `PersonalDataEraser` type, used to type the `erase` parameters.
- `src/infrastructure/runtime/database.ts`: `withTransaction` supplies the session passed to the erase hook.
- `src/modules/tasks/services/index.ts`: supplies `taskService`, whose `create` is used by `fileTask` and the spam case.
- `src/modules/tasks/repository.ts`: supplies `taskRepository`, used to seed and inspect data.
- `src/modules/tasks/tests/factories.ts`: `findAllTasks` reads back stored tasks.
- `src/types/index.ts`: supplies the `TaskKind`, `TaskLinkType` and `TaskSource` enums.

## Notes
- The module doc comment says the ownership rules are defined in `src/modules/tasks/domain/ownership.ts`.
- Matching rules the tests encode:
  - A task is matched by `subjectId` regardless of email.
  - A task is matched by email only when the account's email is verified.
- The spam case seeds a task by passing `website: 'bot'` to `taskService.create`.
