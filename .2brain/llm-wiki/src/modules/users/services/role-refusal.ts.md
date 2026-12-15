---
source: src/modules/users/services/role-refusal.ts
generated_at: 2026-12-14T14:41:36.474467+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/role-refusal.ts

## Purpose
Translates a refused role grant into the HTTP response the client receives. A caller who isn't allowed to hand out roles gets a 403. A role name that can't be assigned gets a 422 on the `role` field. The admin create flow (`src/modules/users/services/create.ts`) and the role door (`src/modules/users/services/role.ts`) share it, so both return the same answers.

## Key elements
- `roleRefusalReject(refusal: GrantRefusal): ResponseReject` is the only export.
  - If `refusal.kind === 'not_granter'`, it returns `roleManagementRequired()`, a 403 `ROLE_MANAGEMENT_REQUIRED` for a granter without `assign:Role`.
  - Any other refusal kind returns `generateReject(422, [fieldError('role', t('users.role-not-assignable'))])`, a translated 422 naming the `role` field.

## Relationships
- `src/modules/access/index.ts` supplies the `GrantRefusal` type and the `roleManagementRequired()` reject. The doc comment says the refusal comes from the access service's audited grant check.
- `src/infrastructure/http/response.ts` supplies `generateReject`, `fieldError` and the `ResponseReject` type used to build the 422.
- `src/infrastructure/i18n/index.ts` supplies `t`, which translates the `users.role-not-assignable` message.
- `src/modules/users/services/role.ts` and `src/modules/users/services/create.ts` are described as the shared consumers: the role door and the admin create.

## Notes
- The internal refusal sentence is never echoed to the client. The 422 always uses the translated message.
- The function distinguishes only `not_granter` from everything else. Every other refusal kind collapses into the same 422.
