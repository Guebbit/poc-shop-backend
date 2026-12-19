---
source: tests/replicas/support/client.ts
source_sha256: 8d765b4a5a85db0407ff4bdd8ce3855ab909d0f17520f0eab04f1b1cde8eef49
context_sha256: 729103ebb26f381e0612917e7d00dba794d3442ef0b5d0f220da525b6203f936
generated_at: 2026-12-19T12:38:38.996322+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/replicas/support/client.ts

## Purpose
A small JSON client for the multi-copy (replicas) test suite. It wraps plain `fetch` against a base URL (a single copy or the proxy), provides the signup-and-login flow every case starts with, and carries the session cookie over for later calls.

## Key elements
- `Answer` (interface): the result of a call, with `status`, `replayed` (true when the `Idempotent-Replayed` header is `'true'`), `setCookie` (the `Set-Cookie` lines) and `body` (parsed JSON, or `undefined` if empty).
- `Session` (interface): a signed-in account, with `bearer` (the access token) and `cookie` (a `Cookie` header carrying the refresh session).
- `call(base, path, init?)`: performs one `fetch` and returns an `Answer`. It does not force a fresh connection, so the proxy decides which copy answers.
- `jsonHeaders(bearer?)`: returns `content-type: application/json`, plus `authorization: Bearer …` when a bearer is given.
- `signUpAndLogIn(base, name)`: POSTs `/account/signup` with `<name>@example.com`, username `name`, the shared password and `termsAccepted: true`, and expects 201. It then POSTs `/account/login` and expects 200. It returns a `Session` with the token from the login body and the cookie built from each `Set-Cookie` line's `name=value` part, joined with `; `.
- `parseBody` and `expectStatus` (module-private): helpers for body parsing and status checks.
- `PASSWORD` (module-private): the one password used by every account in this suite.

## Relationships
- Consumed by the replica tests (`notification-fanout.test.ts`, `rolling-restart.test.ts`, `shared-state.test.ts`), which use it to make calls against copies or the proxy and to set up accounts.
- The signup and login requests target the account endpoints. `src/modules/account/services/signup.ts` is the likely server-side counterpart for `/account/signup`, though this file does not reference it directly.
- `k8s/drill.ts` and `tests/load/checkout.js` are dependency-graph neighbors. Nothing in this file shows how they interact with it.

## Notes
- `parseBody` throws a descriptive error, with the path, status and first 200 characters of the body, when a body is neither empty nor JSON. This covers proxy error pages such as "upstream connect error…", and it avoids a bare `JSON.parse` syntax error.
- `expectStatus` fails early and names the step and body. Without it, for example, a 409 on signup would only show up later as a bearer of `undefined`.
- The `name` passed to `signUpAndLogIn` must be unique per case, because it forms both the email and the username.
- The login body is cast to `{ token: string }` without runtime validation.
