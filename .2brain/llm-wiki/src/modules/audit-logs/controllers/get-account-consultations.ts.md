---
source: src/modules/audit-logs/controllers/get-account-consultations.ts
source_sha256: 756707c33562f00bae2de8f9fba02bfa5c951ecd9ce881631f3cd25c7ba3f41e
context_sha256: 8575d78702e51a51c2344cfe5a3a8a4a830bc8148df76be2317b56a2c749cbfb
generated_at: 2026-12-14T12:12:58.702098+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/controllers/get-account-consultations.ts

## Purpose
Controller for `GET /account/consultations`: returns one page of the times staff opened the caller's own data (the "who opened my data" list). The caller's id comes from the session's auth context, never from the request, so only the caller's own list can be requested.

## Key elements
- `getAccountConsultations`: the exported handler, built with `createListController`.
  - `entity: 'accountConsultations'` identifies the list.
  - `schema`: `ListAccountConsultationsQueryParams` (from `@api/schemas.zod`) extended with the infrastructure `pageSchema` and `pageSizeSchema`, then made `.partial()`.
  - `runList`: calls `auditLogService.listConsultationsOf(request.authContext!.id, parsed)`.

## Relationships
- `src/infrastructure/surfaces/create-list-controller.ts`: supplies the controller factory, which takes the entity name, query schema and `runList` callback.
- `src/infrastructure/http/schemas.ts`: provides `pageSchema` and `pageSizeSchema`, which replace the generated `page` and `pageSize` fields.
- `src/modules/audit-logs/service.ts`: exports `auditLogService`, whose `listConsultationsOf` method is called from `runList` to fetch the data.
- `src/modules/audit-logs/account-routes.ts`: the routes file that exposes this handler (inferred from the neighbor relationship; the file itself doesn't show the registration).

## Notes
- `page`/`pageSize` are swapped for the infrastructure schemas so that an absent value stays absent for `normalizePagination`. `.partial()` makes all query params optional.
- `request.authContext!` uses a non-null assertion. It relies on the `isAuth` check having run earlier in the route, so the route must keep that guard.
- Design background: `docs/modules/audit-logs.md#the-person-can-see-who-looked`.
