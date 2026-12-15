---
source: src/modules/users/services/create.ts
source_sha256: 503fb2eb8dd84135c79e281d9bece481a6ac474ca328a8ffa68ab5f1b87e6717
context_sha256: 67bf1d7abee44e26a5c0e2b10ccba4488527f79ba500efed560d594e91688c05
generated_at: 2026-12-14T14:39:07.172488+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/create.ts

## Purpose
Admin-side user creation. It creates a user without an email confirmation step, optionally grants a tenant role in the same transaction, and records audit and analytics events. The owner never receives a chosen password. Instead, the account starts with an unknown random password and the owner is mailed a link to set their own. The self-service path is `accountService.signup`, not this file.

## Key elements
- **`create(data, context)`** is the only export. It takes `WithServerImage<CreateUserRequest>` and a `CallerContext`. It returns `Promise<ResponseSuccess<UserDocument> | ResponseReject>`: a 201 success envelope, or a reject if the role grant is refused.
  - Password: 32 random bytes as hex, generated with `randomBytes`. Nobody is told it.
  - `verifiedAt`: set to `new Date()`, because the operator typing the address counts as vouching for it.
  - `imageUrl`: `null` is mapped to `undefined`.
  - Role: if `role` is absent, the account is a plain customer and no grant is made.

## Relationships
- **`@modules/access` (`accessService`)**:
  - `grantRefusalAudited` checks the role grant and audits any refusal before anything is written.
  - `assignRole` writes the membership inside the transaction, against `DEPLOYMENT_TENANT_ID` (from `@kernel/access/tenant`) with scope `'tenant'`.
  - `auditRoleAssigned` runs after commit.
- **`./role-refusal`**: `roleRefusalReject` turns a refusal into the reject response.
- **`@kernel/outbox`**: `announceInTransaction` commits the user create, the role grant and the `USER_SETUP_REQUESTED` event (from `../events`) together.
- **`../repository`**: the user insert goes through this module's `userRepository`, using the transaction session. `../model` supplies the `UserDocument` type.
- **`./image`**: `enqueueIfPending(user)` runs on the created user before the response is built.
- **`@infrastructure/observability/audit`, `../audit`**: `recordAudit` writes an `ADMIN_USER_CREATED` success row.
- **`@infrastructure/observability/analytics`, `../analytics`**: `emitAnalyticsEvent` and `buildAnalyticsBase` emit `USER_CREATED` with `admin_created: true`.
- **`@infrastructure/http/response`**: `generateSuccess(user, 201)` builds the response envelope. The `ResponseSuccess` and `ResponseReject` types also come from here.

## Notes
- The role-grant check and its refusal audit happen before any write. An escalation attempt therefore leaves an audit row but no user and no outbox event.
- User creation, role assignment and the setup event share one transaction. A failure leaves nothing behind, so no compensating delete is needed.
- The role-assigned audit runs only after the transaction commits.
- The analytics event deliberately has no target id. A pseudonymous id would be personal data, and analytics consent belongs to the data subject, not the admin.
- The `...data` spread comes after `verifiedAt` in the create payload, so a caller-supplied `verifiedAt` would override the default. `password` is placed last, so it always wins.
- The `role` field is spread into the repository payload along with the rest of `data`. The code says the membership is the only grant and there is no role column.
- See `docs/modules/users.md#creating-with-a-role`.
