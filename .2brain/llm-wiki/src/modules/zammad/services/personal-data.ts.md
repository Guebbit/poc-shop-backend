---
source: src/modules/zammad/services/personal-data.ts
source_sha256: 1110d759ecfbddd33829342f049786b95415d86c957b25af55ec64a7f3ab6c48
context_sha256: e3b9fd6b5eefef1add997a689294f7f555733fdc314130951373bbf915204fcd
generated_at: 2026-12-14T15:09:42.108399+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/services/personal-data.ts

## Purpose
Implements the Zammad module's personal-data hooks: collecting what the module holds about a person for a data export, and erasing it during a hard account delete. The module holds three things about a person: pending contact messages not yet handed over, the Zammad customer id their account maps to, and Zammad's own copy, which is read live for the export.

## Key elements
- `collectPersonalData(subject)`: the export section. It runs three reads in parallel: own pending contacts, the customer mapping, and Zammad's copy. It returns:
  - `pendingContacts`: each with `id`, `email`, `subject` and `message` (empty strings when absent). `name`, `category`, `reference` and `createdAt` (as an ISO string) appear only when present.
  - `customerId`: present only if a mapping exists.
  - `customers`: present only if Zammad's copy was collected.
  
  It rejects if Zammad cannot be read, so the whole export fails.
- `erasePersonalData(subject, session)`: the erase hook. It must run inside a hard delete's transaction and executes sequentially:
  1. Read the customer mapping with `findCustomerIn`.
  2. `queueErasure` with the mapped `zammadUserId` (or an empty list), so the erase job can have Zammad delete its copy.
  3. `deleteOwnContacts`.
  4. `deleteCustomer`.
  5. `deleteProfileSync`.

## Relationships
- `@kernel/registry`: provides the `PersonalDataSubject` type that both hooks take.
- `../repository`: supplies all local data access: `findOwnContacts`, `findCustomer`, `findCustomerIn`, `deleteOwnContacts`, `deleteCustomer`, `deleteProfileSync`.
- `./erase-job`: `queueErasure` writes the erase job that removes the Zammad-side data.
- `./export-section`: `collectZammadCopy` reads Zammad's copy for the export.

## Notes
- The mapping must be read before it is deleted, because it names the Zammad customer the erase job must remove.
- The steps run one after another because a Mongoose `ClientSession` runs one operation at a time.
- The Zammad-side deletion is not done here. It is deferred to the erase job that `queueErasure` writes.
- Further background is in `docs/modules/zammad.md#personal-data`.
