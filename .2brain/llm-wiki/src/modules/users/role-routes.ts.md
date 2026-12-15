---
source: src/modules/users/role-routes.ts
source_sha256: a864925809171788247b76f1d50a13651d366652be9fc0699faa42e16532093e
context_sha256: 359406c269901aa3f6d69fcc26e7a8b65c4d1e788bb8a75ddaa480eab167b9dd
generated_at: 2026-12-14T14:37:30.096118+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/role-routes.ts

## Purpose
Defines the Express router for the "role door": `POST /users/:id/assign-role` and `POST /users/:id/revoke-role`, the only way an existing account gains or loses a staff role. It is a separate router from `./routes` because it must use `isAuth` rather than `isAuthOrCredential`. The `assign:Role` permission is `credential: false`, so API keys must never manage staff roles.

## Key elements
- `router` — the exported Express `Router`.
- `POST /:id/assign-role` — runs `getAuth`, `isAuth`, `requirePermission('assign', 'Role')`, then `postAssignRole`.
- `POST /:id/revoke-role` — runs the same guard chain, then `postRevokeRole`.

## Relationships
- `src/kernel/middlewares/authorizations.ts` — provides `getAuth`, `isAuth` and `requirePermission`, which guard each route.
- `src/modules/users/controllers/post-user-role.ts` — provides the handlers `postAssignRole` and `postRevokeRole`.
- `src/modules/users/module.ts` — not imported here. Per the file's comments, this router is mounted after the router in `./routes`.
- `src/modules/users/tests/unit/role-routes.test.ts` — the unit test for this router.

## Notes
- **Mount order matters.** It is mounted after `./routes`, which lets API keys in. A key's request falls through to this router and `isAuth` answers it 401.
- **Guards are per route, not router-wide.** A key calling any other `/users` path therefore still gets the answer from the earlier router, not a 401 from here.
- **No extra step-up checks.** The `assign:Role` rule in `access` already carries the critical step-up and the `ROLE_MANAGEMENT_REQUIRED` refusal.
- **No `If-Match`.** If two callers name different roles, the last one wins. A repeat of the same request answers 409.
- Further background is in `docs/modules/users.md#the-role-door`.
