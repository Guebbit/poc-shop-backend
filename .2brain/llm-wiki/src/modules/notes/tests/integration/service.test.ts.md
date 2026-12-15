---
source: src/modules/notes/tests/integration/service.test.ts
source_sha256: 99e025fdc250bc8a82c4472710fbfaa62fd6c384afb95843b056a0a8c03a7ab6
context_sha256: 753714977da7e84ab3bd45318d23bdc7a5894aee7d93221371ff6ca1fd5a59cb
generated_at: 2026-12-14T13:05:31.310213+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/tests/integration/service.test.ts

## Purpose
Integration tests for `noteService` running against a real test database. They cover ownership-scoped reads and searches (own, any, or nothing), status lifecycle enforcement on write, one-time stamping of `publishedAt`, exactly-once announcement of a publish, and a body-length ceiling taken from the environment.

## Key elements
- **Module mocks**
  - The audit port is replaced with `auditPortMock()` from `@tests/ports`. The file's comment says `jest.spyOn` can't redefine a CommonJS namespace getter.
  - `emitAnalyticsEvent` is replaced with `jest.fn()`. The rest of the analytics module stays real.
  - Only `imageStore.remove` is stubbed. It resolves `true`, and the exposed `imageStore` mock lets cases assert on removals. `applyImageWriteback` stays real.
- **`setupTestDb()`** sets up the database for the suite.
- **`afterEach`** calls `resetDomainEvents()`, calls `registerTranslationPort(undefined)` and calls `jest.clearAllMocks()`.
- **Helpers**
  - `aPerson()` returns an id-only user.
  - `aCustomer()` returns a user and an `editor` caller context.
  - `anAdmin()` returns a user and an `admin` caller context. The admin holds every `notes.*` key.
- **Test groups visible in this excerpt**
  - `create`:
    - A trimmed draft is written and owned by the caller.
    - A caller with no identity gets 401.
    - A body over `NODE_NOTE_BODY_MAX_LENGTH` gets 422 and nothing is written.
    - A body exactly at the limit is accepted.
    - An audit entry with `NOTE_CREATED` is emitted against the new note.
  - `who may read what`:
    - An owner reads their own draft.
    - Another user's note returns `null`, not a refusal.
    - A caller with `display:Note` reads anyone's note.
    - A missing id returns `null`.
  - `getById on a published note`:
    - Anyone, including an anonymous caller, can read a published note.
    - Draft and archived notes return `null` to strangers, the same as a missing id.
  - `search`:
    - Results are limited to the caller's own notes.
    - A `display:Note` holder sees everyone's notes.
    - Filtering by status works.
    - Text search covers title and body.
    - A translation-port match cannot expose a note the caller can't read.
    - A caller with no notes key gets an empty list.
  - `updateById`: audits changed field names only (`changedFields: ['title']`) and trims text on write. It returns 404 for someone else's note. The excerpt cuts off partway through this group.

## Relationships
- Tests `noteService` (`src/modules/notes/services/index.ts`), and uses `noteRepository` (`src/modules/notes/repository.ts`) to count rows.
- Uses `createNote` and `fieldOf` from `src/modules/notes/tests/factories.ts` to seed data.
- Asserts `notesAuditActions` (`src/modules/notes/audit.ts`) against the mocked `src/infrastructure/observability/audit.ts` port.
- Mocks `src/infrastructure/observability/analytics/index.ts`.
- Imports `NOTE_PUBLISHED` from `src/modules/notes/events.ts`, and uses `onDomainEvent`, `markDomainEventsWired` and `resetDomainEvents` from `src/kernel/events.ts`. These are used for the publish-announcement checks, which are beyond the excerpt.
- Imports `outboxEventModel` and `settleOutboxNudges` from `src/kernel/outbox.ts`. These are used for the outbox checks beyond the excerpt.
- Registers a stub `TranslationPort` through `src/kernel/translation.ts` to test text search.
- Uses `NoteStatus` from `src/types/index.ts`.
- Test support: `@tests/setup-test-db`, `tests/support/environment.ts` (`withEnvironmentOverrides`), `@tests/ports` (`observePort`, `auditPortMock`), `@tests/response` (`asSuccess`, `asReject`), `tests/support/callers.ts` (`callerContextAs`, `testCallerContext`), `tests/support/ids.ts` (`MISSING_ID`) and `@tests/stub` (`asStub`).
- `tests/integration/kernel/outbox.test.ts` is a neighbor in the graph. The excerpt shows no direct interaction with it.

## Notes
- Unauthorized reads return `null` rather than a 403. Unauthorized updates return 404. Both avoid revealing whether a note exists.
- Env-dependent cases wrap their assertions in `withEnvironmentOverrides`, and the `create` tests check the row count after it returns.
- The `jest.mock` factories rely on `jest.requireActual`, and the image-store mock is read back with `jest.requireMock`.
