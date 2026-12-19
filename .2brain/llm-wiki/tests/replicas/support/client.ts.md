---
source: tests/replicas/support/client.ts
<<<<<<< HEAD
source_sha256: 4ec5f97083d8a3fb845f3b7645261756843d86abc6b163d14b1cd73fb447f357
context_sha256: 729103ebb26f381e0612917e7d00dba794d3442ef0b5d0f220da525b6203f936
generated_at: 2026-12-14T15:54:58.871673+00:00
=======
source_sha256: 8d765b4a5a85db0407ff4bdd8ce3855ab909d0f17520f0eab04f1b1cde8eef49
context_sha256: 28cf5f304ee9042dafb4dd93f839650724f40b79b2fdff0df7e36331864b88d3
generated_at: 2026-12-19T06:31:09.078959+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/replicas/support/client.ts

## Purpose
<<<<<<< HEAD
A small JSON client for the multi-copy (replicas) test suite. It wraps plain `fetch` against a base URL (a single copy or the proxy), provides the signup-and-login flow every case begins with, and carries the session cookie over so cases can reuse the account against any copy.

## Key elements
- `Answer` (interface): the result of a call, with `status`, `replayed` (true when the `Idempotent-Replayed` header is `'true'`), `setCookie` (the `Set-Cookie` lines) and `body` (parsed JSON, `undefined` when empty).
- `Session` (interface): a signed-in account, with `bearer` (access token) and `cookie` (the `Cookie` header carrying the refresh session).
- `call(base, path, init?)`: does `fetch(base + path, init)`, reads the body as text, and returns an `Answer`. It does not force a fresh connection, so the proxy decides which copy answers.
- `jsonHeaders(bearer?)`: returns `content-type: application/json`, plus `authorization: Bearer …` when a bearer is given.
- `signUpAndLogIn(base, name)`: POSTs `/account/signup` with `<name>@example.com`, username `name`, the shared password and `termsAccepted: true`, expecting 201. It then POSTs `/account/login`, expecting 200, and returns a `Session` made of the `{ token }` from the body and the cookie built from the `Set-Cookie` lines.
- `PASSWORD` and `expectStatus` (module-private): `PASSWORD` is the single password used for every account in the suite. `expectStatus` throws an `Error` naming the step, the actual and expected status, and the JSON body when the status differs.

## Relationships
- `src/modules/account/services/signup.ts`: the server-side account service behind the `/account/signup` call that `signUpAndLogIn` makes.
- `tests/replicas/notification-fanout.test.ts`, `rolling-restart.test.ts` and `shared-state.test.ts`: the multi-copy cases that sit alongside this client in the replicas suite, and the likely consumers of these helpers.
- `k8s/drill.ts` and `tests/load/checkout.js`: neighbors in the dependency graph. Nothing in this file shows how they interact with it.

## Notes
- `name` must be unique per case, since it forms both the email and the username. A repeated signup would answer 409, and `expectStatus` turns that into an explicit error rather than a later `undefined` bearer.
- `call` assumes every body is JSON or empty. `JSON.parse` will throw on any other body.
- The cookie is built by keeping only the part of each `Set-Cookie` line before the first `;`, joined with `; `, so cookie attributes are dropped.
- `signUpAndLogIn` casts the login body to `{ token: string }` without validating it.
=======
A small JSON client for the multi-copy (replicas) test suite. It wraps plain `fetch` against a base URL (a single copy or the proxy), provides the signup/login flow every case begins with, and carries the session cookie over into later calls.

## Key elements
- `Answer` (interface): result of a call, with `status`, `replayed` (true when the `Idempotent-Replayed` header is `'true'`), `setCookie` (the `Set-Cookie` lines) and `body` (parsed JSON, or `undefined` if empty).
- `Session` (interface): a signed-in account, with `bearer` (access token) and `cookie` (a `Cookie` header carrying the refresh session).
- `call(base, path, init?)`: performs `fetch(base + path, init)`, reads the body as text and returns an `Answer`. It does not force a fresh connection, so the proxy decides which copy answers.
- `jsonHeaders(bearer?)`: returns a `content-type: application/json` header, plus `authorization: Bearer …` when a token is given.
- `signUpAndLogIn(base, name)`: POSTs `/account/signup` with email `<name>@example.com`, username `name`, the shared password and `termsAccepted: true`, and expects 201. It then POSTs `/account/login` and expects 200. It returns a `Session` whose `bearer` is the `token` from the login body and whose `cookie` is the `name=value` part of each `Set-Cookie` line, joined with `; `.
- Private helpers:
  - `parseBody` returns `undefined` for an empty body and parsed JSON otherwise. For any other body, such as a proxy error page, it throws an error that includes the status, path and the first 200 characters of the body.
  - `expectStatus` throws unless the status matches, naming the step and the JSON body.
  - `PASSWORD` is the single password used by every account in the suite.

## Relationships
- The replica tests `tests/replicas/rolling-restart.test.ts` and `tests/replicas/shared-state.test.ts` are the neighbors that sit alongside this support module. They are the likely consumers of `call`, `jsonHeaders` and `signUpAndLogIn`.
- The `/account/signup` and `/account/login` endpoints it calls belong to the account module (`src/modules/account/services/signup.ts`).
- `src/modules/account/tests/integration/cookie-hardening.test.ts` and `k8s/drill.ts` are graph neighbors. Nothing in this file shows a direct interaction with either.

## Notes
- `name` must be unique per case, because it forms both the email and the username. A repeated name makes signup answer 409, which `expectStatus` reports as an error.
- Only `call` and `jsonHeaders` are exported helpers besides `signUpAndLogIn`. The `Answer` and `Session` types are also exported. The password and the status and body checks are internal.
- Every response body is assumed to be JSON or empty. The `as` casts on the parsed body, including the login `{ token }` shape, are not validated at runtime.
>>>>>>> core
