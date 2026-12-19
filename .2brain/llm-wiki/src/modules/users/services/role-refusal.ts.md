---
source: src/modules/users/services/role-refusal.ts
generated_at: 2026-12-19T12:23:36.276770+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/role-refusal.ts

## Purpose
Translates a refused role grant into the HTTP answer. A granter who may not hand out roles gets a 403. A role name that cannot be given gets a 422 on the `role` field. It is shared by the admin create flow (`src/modules/users/services/create.ts`) and the role door (`src/modules/users/services/role.ts`), so both return the same rejection.

## Key elements
- `roleRefusalReject(refusal: GrantRefusal): ResponseReject` is the only export.
  - If `refusal.kind === 'not_granter'`, it returns `roleManagementRequired()`, a 403 `ROLE_MANAGEMENT_REQUIRED` for a granter without `assign:Role`.
  - Any other kind returns `generateReject(422, [fieldError('role', t('users.role-not-assignable'))])`, a translated 422 naming `role`.
  - The internal refusal sentence is never echoed to the client.

## Relationships
- **`src/modules/access/index.ts`** provides `roleManagementRequired` and the `GrantRefusal` type.
- **`src/infrastructure/http/response.ts`** provides `generateReject`, `fieldError` and the `ResponseReject` type used to build the result.
- **`src/infrastructure/i18n/index.ts`** provides `t`, which translates the `users.role-not-assignable` message.
- **`src/modules/users/services/create.ts` and `src/modules/users/services/role.ts`** are the callers named in the module doc comment.

## Notes
- The function is pure. It maps a refusal to a reject and does not perform the grant or the audit itself.
- Every refusal kind other than `not_granter` is treated as a 422 on `role`.
