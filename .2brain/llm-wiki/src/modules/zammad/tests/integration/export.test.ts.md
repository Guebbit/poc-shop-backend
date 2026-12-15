---
source: src/modules/zammad/tests/integration/export.test.ts
source_sha256: 6e64d30d8888c9bd5c01924fc85c63578662222994efe298992355aa487f6f0e
context_sha256: 4582286177beee525036b8812f55bde4394a53bb10d1e7c6ab7210ad8fcb349f
generated_at: 2026-12-14T15:11:47.700410+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/tests/integration/export.test.ts

## Purpose
Integration tests for Zammad's section of the account personal-data export (GDPR Art. 15). They check what the section contains (customer, tickets, all articles including internal notes, files the customer sent), what it must leave out (staff author identity, staff attachments, other people's tickets), and that any failure to read Zammad rejects the whole export rather than returning a partial one.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `useZammad()` / `zammad()`: harness handle to the Zammad stub for the running case. Used to add users and tickets, simulate quirks (`searchQuirks`), take the stub down (`goDown`) and inspect `requests`.
- `MIB`: one mebibyte in bytes, used to build oversized attachments.
- `seedConversation(customerId, email)`: seeds a Zammad user and one ticket with three articles: a customer mail with an image attachment, a staff reply, and an internal staff note with a text attachment.
- Test groups, all calling `zammadService.collectPersonalData(personalDataSubjectOf(user))`:
  - **the zammad section**:
    - Content: returns customer, tickets, article bodies in order, and the customer's attachment as filename, contentType, size and base64.
    - Redaction: the serialised output excludes staff email, name and staff attachment name, but keeps the customer's own `Ada <ada@example.com>`.
    - Customer lookup: finds a customer by verified email even without a stored mapping, and returns `[]` for an unverified address.
    - Ticket filtering: other customers' tickets are excluded even if Zammad ignores search conditions.
    - Failure cases: rejects with `does not page` if Zammad ignores paging, and with `longer than` for a single file over 50 MiB or files whose total exceeds the cap (two 33 MiB files). A mapped customer missing in Zammad is skipped.
  - **Zammad down**: rejects with `Zammad answered 503`.
  - **the module off**: with `NODE_ZAMMAD_URL` unset, returns `{ pendingContacts: [] }` and makes no requests.

## Relationships
- `src/modules/users/tests/factories.ts` (`createUser`): creates users, verified or not.
- `src/modules/users/index.ts` (`personalDataSubjectOf`) and `src/modules/users/services/personal-data-subject.ts`: build the subject passed to the service.
- `src/modules/zammad/services/index.ts` (`zammadService`): the unit under test.
- `src/modules/zammad/repository.ts` (`upsertCustomer`): stores the user-to-Zammad-customer mapping.
- `src/modules/zammad/tests/harness.ts` (`useZammad`): provides the Zammad HTTP stub.
- `tests/support/setup-test-db.ts` and `tests/support/environment.ts` (`setEnvironment`): test DB setup and environment overrides.

## Notes
- The unverified-address test exists because anyone can sign up with someone else's email.
- The size-limit tests use a 50 MiB per-file cap and a total cap of 66 MiB or less; the exact limits are not stated in this file, only the `longer than` error.
- Attachments from internal staff articles are excluded, but the internal article body is included.
