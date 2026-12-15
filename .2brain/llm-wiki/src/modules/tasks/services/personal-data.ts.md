---
source: src/modules/tasks/services/personal-data.ts
source_sha256: ee729ceb2c76ba6a82a765e87d1d8024b1c08b290bb3357388f32d99be1a289d
context_sha256: 122c8eaa27226617c6c4954f3b3d141f27c7797ccda0da3e2a97120f04ddebdd
generated_at: 2026-12-14T14:26:06.228995+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/services/personal-data.ts

## Purpose
Implements the tasks module's two `personalData` halves: the data-subject export and the erasure. Both share `ownTasksFilter` and cover exactly the same set of tasks, so they live together.

## Key elements
- `findOwnTasks(subject)` – pages through all of a person's own visitor tasks via `taskRepository.findAll` with the raw `ownTasksFilter` (signed-in tasks plus those sent under their verified address), using `readAll` and `MAX_CONFIGURED_PAGE_SIZE`.
- `findOwnTasksForExport(subject)` – `findOwnTasks` mapped to `ExportTask` objects. It matches exactly the set `eraseOwnTasks` removes.
- `findSystemTasksForExport(subject)` – system-source tasks matched by `subjectId` only (`TaskSource.system`), mapped to `ExportSystemTask`.
- `eraseOwnTasks(subject, session)` – the `personalData.erase` hook. It runs inside a hard-delete transaction and performs these steps in sequence:
  1. Delete the person's visitor tasks (`deleteOwned`) and collect the deleted ids.
  2. Delete system tasks that are the person's own (`deleteSystemAbout`).
  3. Detach the account from system tasks that outlive it (`detachSubject`).
  4. Scrub the person's name as assignee and note author (`forgetStaff`).
  
  It returns an `AfterErase` callback that mails the support mailbox, or `undefined`.
- `toExportTask` / `toExportSystemTask` / `exportNotesOf` (private) – build plain export objects. Optional fields are included only when set, and dates are serialized as ISO strings.
- `mailErasureNotice(ids)` (private) – builds `erasureNoticeEmail` in the default locale and enqueues it to `supportEmail()`.

## Relationships
- **`../repository`** (`taskRepository`): all reads and deletes/updates (`findAll`, `deleteOwned`, `deleteSystemAbout`, `detachSubject`, `forgetStaff`).
- **`../domain`**: supplies `ownTasksFilter`, which is shared by export and erasure.
- **`../model`**: `TaskDocument` type for the lean documents.
- **`../emails`**: `erasureNoticeEmail` builds the notice content.
- **`../contact-delivery`**: `supportMailboxIsHelpdesk()` decides whether the notice is suppressed.
- **`@infrastructure/adapters/mailer`** and **`config`**: `enqueueEmail` and `supportEmail()` send the notice.
- **`@infrastructure/i18n`**: `getDefaultLocale()` sets the notice's locale.
- **`@infrastructure/persistence/search`**: `readAll` and `MAX_CONFIGURED_PAGE_SIZE` handle pagination.
- **`@infrastructure/persistence/create-repository`**: `toObjectId` and the `Lean` type.
- **`@kernel/registry`**: `PersonalDataSubject` and `AfterErase` types, which define the hook contract.
- **`@types`**: `TaskSource`, `ExportTask` and `ExportSystemTask`.

## Notes
- The export deliberately uses `findAll` with a raw filter rather than `search`'s `email` spec. That spec is a regex, so a substring match could expose another person's task.
- Export objects are real plain objects, not type-level `Omit`s. A Mongoose document's `toJSON()` would still serialize staff fields.
- Exports hide staff data: note authors, `assigneeId`, the dedup key and reminder stamps. Notes show only body and time.
- Erasure runs only in a hard delete's transaction, never at the reversible lock, so a restore finds every message.
- Erasure steps are sequential because a `ClientSession` runs one operation at a time.
- The support notice lists deleted tasks by `[#ref]` only, so staff can delete the mailbox copies. It is sent only after commit, and only if tasks were deleted. It is skipped when the support mailbox is a help desk, since it would land there as a ticket. If queueing fails, the caller logs the error and the erasure stands.
