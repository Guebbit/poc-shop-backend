---
source: tests/integration/stale-bearer-public-routes-shop.test.ts
source_sha256: 95f77da8e3200d7f13f09546648a03c02d08c55c2eb61768f29d119b45492c91
context_sha256: 8a58e97729f74e8b677d2531d54ea3583e923aa44e4e1aa84fdb8cbc030d34c0
generated_at: 2026-12-14T15:51:29.751787+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/stale-bearer-public-routes-shop.test.ts

## Purpose
Integration test checking that `POST /tasks`, a shop public route that accepts a sign-in but doesn't require one, refuses a bearer token whose session no longer exists with 401 `invalid_token`. It is the shop-side counterpart of `stale-bearer-public-routes.test.ts`. It is a separate file so that a tier without the shop has no test importing a shop module.

## Key elements
- `CONTACT_PAYLOAD`: a valid contact message (name, email, subject, message) sent on every request.
- `describe('POST /tasks, which accepts a sign-in without requiring one')`: calls `useAltcha()` in `beforeEach` and holds three cases:
  - **Revoked bearer:** signs in with `authenticateAs('user')`, then calls `dropAllSessions(user.id)`. The request returns 401 with `WWW-Authenticate: Bearer error="invalid_token"`. The same solved challenge is then retried without the token and returns 202, so the single-use human check was not spent by the refused request. Exactly one task is stored.
  - **Good bearer:** returns 202, and the stored task's `subjectId` equals the signed-in user's `_id`.
  - **No bearer (guest):** returns 202, and the stored task's `subjectId` is undefined.

## Relationships
- `tests/support/http.ts` supplies `api()` and `authenticateAs()`, which return the `{ user, bearer }` pair used here.
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called at module level to prepare the test database.
- `tests/support/altcha.ts`: `useAltcha()` and `solvedChallenge()` supply the human-check headers.
- `src/modules/account/tests/factories.ts`: `dropAllSessions` revokes the user's sessions to make the bearer stale.
- `src/modules/tasks/tests/factories.ts`: `findAllTasks` reads stored tasks for assertions.

## Notes
- The first test sends the same solved challenge twice, once with the dead bearer and once without. Its 202 on retry is what shows the 401 happened before the challenge was consumed.
- The file imports through the `@tests/...` and `@modules/...` aliases. `@tests/http`, `@tests/setup-test-db` and `@tests/altcha` correspond to files under `tests/support/`. `tests/support/api.ts` is a listed graph neighbor, but this file does not import it directly.
