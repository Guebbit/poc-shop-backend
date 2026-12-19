---
source: src/modules/users/services/role-refusal.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:33:13.012275+00:00
=======
generated_at: 2026-12-19T06:24:29.594106+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/role-refusal.ts

## Purpose
<<<<<<< HEAD
Turns a refused role grant into the HTTP answer. A caller who isn't allowed to hand out roles gets a 403. A role name that can't be given gets a 422 on the `role` field. The admin create flow (`src/modules/users/services/create.ts`) and the role door (`src/modules/users/services/role.ts`) share it, so both respond the same way.

## Key elements
- `roleRefusalReject(refusal: GrantRefusal): ResponseReject` is the file's only export.
  - If `refusal.kind === 'not_granter'`, it returns `roleManagementRequired()`. This is a 403 `ROLE_MANAGEMENT_REQUIRED` for a granter without `assign:Role`.
  - For any other kind, it returns `generateReject(422, [fieldError('role', t('users.role-not-assignable'))])`. The message is translated.

## Relationships
- `src/modules/access/index.ts` supplies the `GrantRefusal` type and `roleManagementRequired()`. Per the doc comment, the refusal comes from the access service's audited grant check.
- `src/infrastructure/http/response.ts` supplies `generateReject`, `fieldError` and the `ResponseReject` type.
- `src/infrastructure/i18n/index.ts` supplies `t`, which translates the `users.role-not-assignable` message.
- `src/modules/users/services/role.ts` and `src/modules/users/services/create.ts` are the callers named in the module doc (the role door and the admin create).

## Notes
- The refusal's internal sentence is never echoed to the client. The 422 always uses the translated generic message.
- Only the `not_granter` kind gets a 403. Every other refusal kind becomes the same 422.
=======
Translates a refused role grant into an HTTP rejection. A caller who isn't allowed to hand out roles gets a 403. A role name that can't be given gets a 422 on the `role` field. It is shared by the admin create flow and the role door (`src/modules/users/services/role.ts`), so both return the same answer.

## Key elements
- `roleRefusalReject(refusal: GrantRefusal): ResponseReject`: the only export.
  - If `refusal.kind === 'not_granter'`, it returns `roleManagementRequired()`. This is a 403 `ROLE_MANAGEMENT_REQUIRED` for a granter without `assign:Role`.
  - Any other refusal kind returns `generateReject(422, [fieldError('role', t('users.role-not-assignable'))])`. The message is translated.

## Relationships
- `src/modules/access/index.ts` supplies `roleManagementRequired` and the `GrantRefusal` type. According to the doc comment, the refusal comes from the access service's audited grant check (`grantRefusalAudited`).
- `src/infrastructure/http/response.ts` supplies `generateReject`, `fieldError` and the `ResponseReject` type used to build the 422.
- `src/infrastructure/i18n/index.ts` supplies `t`, which translates the `users.role-not-assignable` message.
- `src/modules/users/services/role.ts` and `src/modules/users/services/create.ts` are the consumers named in the module doc: the role door and the admin create.

## Notes
- The refusal's internal sentence is never echoed to the client. The 422 always uses the fixed translated message.
- Every refusal kind other than `not_granter` is reported as a 422 on `role`.
>>>>>>> core
