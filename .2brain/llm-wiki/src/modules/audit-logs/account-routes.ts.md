---
source: src/modules/audit-logs/account-routes.ts
source_sha256: d1bb7336b65ed4a01ffa6d7adf7a7329b55cf7dec308111d668b6f6e8cf57ef2
context_sha256: 2f5d844b144e7a31b80494893d0fe8ca62be94725f0184e4910e859677e99ede
generated_at: 2026-12-14T12:12:23.059709+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/account-routes.ts

## Purpose
Defines the `/account` router for the `audit-logs` module. It exposes the person's own list of who opened their data. It is mounted beside `account`'s own router, the same way `addresses` is, because `account` has no `/consultations` route of its own. The file's doc comment points to `docs/modules/audit-logs.md#the-person-can-see-who-looked`.

## Key elements
- `accountRouter`: an Express `Router`, and the file's only export. It has three registrations, in this order:
  - `accountRouter.use(getAuth)` resolves the session for every route below it. Whether a route needs a session is decided later by `isAuth`.
  - `accountRouter.use(noStore)` makes responses non-cacheable. The comment says this is because they hold personal data about the caller, and that `account`'s own router does the same.
  - `GET /consultations` runs `isAuth` and then `getAccountConsultations`.

## Relationships
- `src/kernel/middlewares/authorizations.ts`: supplies `getAuth`, applied router-wide, and `isAuth`, applied to the consultations route.
- `src/infrastructure/http/middlewares/cache.ts`: supplies `noStore`, applied router-wide.
- `src/modules/audit-logs/controllers/get-account-consultations.ts`: supplies `getAccountConsultations`, the handler for `GET /consultations`.
- `src/modules/audit-logs/module.ts`: the module definition that is a graph neighbor of this file. The file doesn't import it, so the mounting under `/account` is not visible here.

## Notes
- The route uses `isAuth`, not `isAuthOrCredential`, so an API key gets a 401. Only an authenticated session can read this list.
- `getAuth` and `noStore` are registered before the route, so they apply to anything later added to this router.
