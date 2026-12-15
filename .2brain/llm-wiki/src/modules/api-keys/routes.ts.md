---
source: src/modules/api-keys/routes.ts
source_sha256: c696d00d519366eaf53298ab2219c7391db549b33c8fe4f7b4519e2224fd0f4a
context_sha256: 94ed39082221143fb185447aa7d7abda5b3783e2ef0991f11096e907b65892cb
generated_at: 2026-12-14T12:09:22.846544+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/routes.ts

## Purpose
Defines the `/api-keys` Express router, which is the admin surface for listing, reading, minting, and revoking API keys. Every route requires a human session and an `<action>:ApiKey` permission. The credentials this module mints are meant for other routes, not these.

## Key elements
- `router`: the exported Express `Router`.
- `router.use(getAuth, isAuth)`: applies to all routes. It requires session authentication.
- `GET /`: needs `read` on `ApiKey` and calls `listApiKeys`. It lists keys without their secrets.
- `GET /:id`: needs `read` on `ApiKey` and calls `getApiKey`. It returns one key without its secret.
- `POST /`: needs `create` on `ApiKey` and calls `mintApiKey`. It mints a key.
- `DELETE /:id`: needs `delete` on `ApiKey` and calls `revokeApiKey`. It revokes a key.

## Relationships
- `src/kernel/middlewares/authorizations.ts` supplies `getAuth`, `isAuth`, and `requirePermission`, which this file uses for authentication and permission checks.
- `src/modules/api-keys/controllers/get-api-keys.ts` provides `listApiKeys`.
- `src/modules/api-keys/controllers/get-api-key.ts` provides `getApiKey`.
- `src/modules/api-keys/controllers/post-api-key.ts` provides `mintApiKey`.
- `src/modules/api-keys/controllers/delete-api-key.ts` provides `revokeApiKey`.
- `src/modules/api-keys/module.ts` is a graph neighbor. This file doesn't import it, and presumably it mounts the router.

## Notes
- The router deliberately uses `isAuth` instead of `isAuthOrCredential`. Nothing here reads `authContext`, so it would qualify for `isAuthOrCredential` on a mechanical test. The exclusion is intentional: a credential that could mint credentials would never need rotating. Issuing and revoking keys therefore stays a session-authenticated human action.
- The route comments say list and read responses never include key secrets.
