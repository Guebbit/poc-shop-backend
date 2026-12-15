---
source: src/modules/tasks/tests/contract/api.contract.test.ts
source_sha256: 4ea2ec1455ce279d0a705aee2c771f31f0898c610d628511751b32621025de71
context_sha256: f34040bea1172cdddb73b4c1330e19bb509ad20b324e95706db5eac5b1da5444
generated_at: 2026-12-14T14:27:23.412316+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/contract/api.contract.test.ts

## Purpose
Contract tests for the `/tasks` resource, which has a public write endpoint (`POST /tasks`, `security: []`) alongside admin-only endpoints. The tests check that the public response exposes no admin fields and that the admin routes return 401/403 instead of leaking a list. Records are created through the public endpoint, since no fixture builder exists, so the asserted payloads are what the app actually produces.

## Key elements
- `CONTACT_PAYLOAD`: a valid contact-form body (`name`, `email`, `subject`, `message`). Each case overrides only the field it tests.
- `createContactTask()`: posts `CONTACT_PAYLOAD` to `/tasks`, throws a descriptive error if the status isn't 202, then reads the id of the last stored task through `findAllTasks()`. The id comes from storage because a 202 has no body.
- `describe('POST /tasks')`:
  - A valid submission returns 202 with an empty body and no `location` header.
  - New tasks are stored with status `new`.
  - `category` and `reference` are kept as sent.
  - An out-of-list category, a malformed email, a missing message and a message over 5000 characters each return 422.
  - `name` is optional.
- `describe('POST /tasks — the contract bounds…')`:
  - Rejects an email longer than 254 characters.
  - Rejects whitespace-only `subject`, `message`, `reference` and `name` with 422. The error's `details` names the field.
  - Trims the text it keeps.
- `describe('GET /tasks')`:
  - Admin gets 200.
  - An empty list returns `items: []`.
  - `pageSize=500` and `page=0` return 422 with `application/problem+json`.
  - Filters by `category`.
  - A `status` outside the enum returns 422.
- `describe('POST /tasks/search')`: the body-based sibling of the list.
  - Returns 200 for admin.
  - Filters on a body field (`status`).
  - Applies the same pagination and status 422 rules as the query form.
- `describe('GET /tasks/{id}')`:
  - Admin gets 200 with a body matching `{ id, subject }`.
  - A missing id and a malformed id both return 404.
  - A non-admin `user` gets 403 and a guest gets 401.
- `describe('the status doors')`: `PATCH` and `PUT` on `/tasks/{id}` return 405, with `Allow: DELETE, GET, HEAD, OPTIONS`. A further test, "resolves, marks as spam and reopens…", begins here, but its body is cut off in the source shown.

## Relationships
- `@tests/contract` is imported for its side effects to set up contract checks.
- `setupTestDb()` from `tests/support/setup-test-db.ts` is called at module level to provision the test database.
- `api` and `authenticateAs` come from `tests/support/http.ts`. `authenticateAs('admin' | 'user')` returns a `bearer` token.
- `MISSING_ID` from `tests/support/ids.ts` is used for the not-found case.
- `findAllTasks` from `../factories` (`src/modules/tasks/tests/factories.ts`) reads stored tasks for assertions and id lookup.
- The imports `createUser` (`src/modules/users/tests/factories.ts`), `auditLogger` (`src/infrastructure/adapters/logger.ts`) and `outboxEventModel` (`src/kernel/outbox.ts`) are not used in the portion shown.
- `tests/support/api.ts` is a graph neighbor, but the visible part of the file has no direct use of it.

## Notes
- Several comments say the tests deliberately mirror the validation of the other search endpoints. The `GET /tasks` and `POST /tasks/search` pagination and status cases are written so the two forms cannot disagree.
- The `maxLength` limits live in `openapi.yaml`, so these tests pin the generated schema's enforcement end to end.
- The controller trims input before the generated field validates it, so the tests check that the contract ceilings still hold after trimming.
