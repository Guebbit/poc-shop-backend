---
source: src/modules/users/tests/contract/api.contract.test.ts
source_sha256: bc8326484d671a5dfb27b069f7374ee5bbb6b637394166ef02d3b1c2a47e1f8f
context_sha256: d3b26953250dbabb1bd37d53de960003fdb2b56756e495183b2124cd6dd469e0
generated_at: 2026-12-14T14:42:42.858079+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/contract/api.contract.test.ts

## Purpose
Contract tests for the `/users` and `/account` HTTP endpoints. Its main job is to act as a credential-leak guard. `openapi.yaml`'s `User` schema declares `additionalProperties: false`, so any undeclared field on a user response (a password, an argon2 hash) fails here, including fields nobody thought to name.

## Key elements
- **`setupTestDb()`**: sets up the test database for the suite.
- **`jest.mock('@infrastructure/observability/audit', ...)`**: replaces the audit port with `auditPortMock()` from `@tests/ports`. It is replaced rather than spied on because `jest.spyOn` can't redefine the non-configurable getter a CommonJS namespace import exposes under swc.
- **`activeOf(id)`**: reads the stored `active` flag through `userRepository.findById`.
- **`roleOf(id)`**: reads the account's tenant role through the access module's `accessService` for `DEPLOYMENT_TENANT_ID`.
- **`assertNoCredentials(payload)`**: serializes a body and asserts it contains neither `password` nor `$argon2`.
- **`storePhone(userId, phone)`**: writes a phone encrypted with `encryptPii` under `phoneAad(userId)`. It is a `const` arrow declared mid-file, after the `GET /users` tests that use it. The factory writes plaintext, which no code path reads back.
- **Test groups visible in the provided content:**
  - `GET /users`:
    - Contract and no-credentials check.
    - Each item carries `role`, matching `GET /users/:id`.
    - The `deleted` filter: absent lists live accounts only, `only` lists soft-deleted ones, `include` lists both.
    - List items omit `phone`, `website` and `pendingEmail`, and include `actions`.
  - `GET /users/{id}`: contract and no-credentials check.
  - `GET /account`: contract and no-credentials check, plus `Cache-Control: no-store`.
  - `POST /account/signup`: returns 201 for a new account and 409 for an already-registered email.
  - `POST /users` (admin create):
    - A null `imageUrl` gets 422.
    - `locale` is canonicalized (`PT-br` becomes `pt-BR`), and a malformed tag gets 422.
    - Creation succeeds without a password, and the `USER_SETUP_REQUESTED` event is emitted once for the new id.
    - A `password` or `sendSetupEmail` in the body gets 422 and creates nobody.
    - Undeclared `verifiedAt`, `analyticsConsent` and `phone` fields get 422 and create nobody.
  - `PUT /users/{id}`: begins at the end of the provided content.

## Relationships
- **`@tests/http`** (`tests/support/api.ts`): provides `api()`, `authenticateAs` and `authenticateAsRole` for authenticated requests.
- **`@modules/users/tests/factories`**: provides `createUser`, `PLAIN_PASSWORD` and `userRepository`. The repository is used for direct reads and writes (`findById`, `findOne`, `updateMany`).
- **`@modules/access`** (`src/modules/access/index.ts`) and **`@modules/access/tests/factories`**: `accessService` is imported from the access module and backs `roleOf`. `membershipModel` is imported from the factories.
- **`@kernel/access/tenant`**: supplies `DEPLOYMENT_TENANT_ID`.
- **`@kernel/events`**: `markDomainEventsWired`, `onDomainEvent` and `resetDomainEvents` are used to observe `USER_SETUP_REQUESTED`, which comes from `../../events`. The `POST /users` suite resets the events in `afterEach`.
- **`@kernel/outbox`**: `settleOutboxNudges()` flushes the outbox before the event assertion.
- **`@infrastructure/security/pii-encryption`** and **`../../model`**: `encryptPii` and `phoneAad` are used by `storePhone`.
- **`@infrastructure/observability/audit`**: mocked, with `auditPort` and `observePort` imported to inspect it.
- **`@tests/clock`** (`tests/support/clock.ts`): `freezeDate` and `advanceDate`.
- **`@kernel/config`**: `reauthWindowSeconds`.
- **`@tests/credentials`**: `credentialHolding`.
- **Imported but not used in the visible portion:** `authenticateAsRole`, `membershipModel`, `auditPort`, `observePort`, `freezeDate`, `advanceDate`, `reauthWindowSeconds`, `credentialHolding`, `activeOf` and `roleOf`. They are presumably used by the later `PUT /users/{id}` and other tests.

## Notes
- Side-effect import `@tests/contract` is first. It is presumably what applies the OpenAPI contract validation to responses.
- `POST /users` deliberately accepts no password. The owner sets one through the setup email, and the paths that can set a password are listed in `tests/contract/password-set-paths.test.ts`.
- A comment notes that the `?role=` filter on `GET /users` was removed on purpose. `role` is now a membership fact, not a document column.
- The list-role test exists because the list endpoint once serialized through the document's `toJSON`, which has no role. Every item silently lost `role`.
- `assertNoCredentials` is a substring check, so any response containing the word "password" fails it.
- The `phone` field is refused on create because a plaintext phone can't be decrypted by the presenter. That would cause a 500 on the response and on every later read.
