---
source: src/modules/account/tests/unit/breached-passwords.test.ts
source_sha256: 56d9cdfa91231329dac898e585c56966d048c2d425e2136a544ee943901b8ae8
context_sha256: bed78825cd5a04a05ab3ffa42b5e1dfc440efb121d9e8eb3e34cfa0cb33e295e
generated_at: 2026-12-14T11:57:23.591366+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/unit/breached-passwords.test.ts

## Purpose
Unit tests for the account module's breached-password checks. They cover rung 1 (the bundled list), rung 2 (the HIBP range API, with `fetch` faked), and `assertPasswordNotBreached`, which combines both. The file also guards the shared password fixtures against ending up on the bundled list.

## Key elements
- **`IN_LIST_PASSWORD` / `NOT_IN_LIST_PASSWORD`**: constants for a password known to be in the committed list (`Password1!`) and one that isn't (`Xk9$mQzR7pL2!`).
- **`textResponse(body, ok)`**: builds a real `Response` (status 200, or 503 when `ok = false`) so the code under test can read the body as a stream with a byte cap.
- **`afterEach`**: calls `jest.restoreAllMocks()`.
- **`isInBundledBreachList` tests**:
  - A known list entry matches and an unlisted password doesn't.
  - `it.each` asserts that the shared fixtures `PLAIN_PASSWORD`, `REPLACEMENT_PASSWORD`, `MINIMAL_PASSWORD` and `PASSPHRASE_PASSWORD` are not on the list.
- **`checkHibpRange` tests**:
  - Only the first 5 hex characters of the uppercase SHA-1 hash go into `https://api.pwnedpasswords.com/range/<prefix>`.
  - A matching suffix returns `{ breached: true, count }`.
  - A suffix line with count 0 (padding) is ignored.
  - `fetch` is called with `redirect: 'error'`.
  - It fails open (`{ breached: false }`) for a body over 1,048,576 bytes, a rejected `fetch`, or a non-200 response.
- **`checkPasswordBreach` tests**:
  - Common passwords are flagged from the list alone, with HIBP off.
  - A rung 1 hit short-circuits without calling `fetch`.
  - Rung 2 is skipped when `NODE_PASSWORD_BREACH_HIBP` is `off`.
  - A rung 1 miss falls through to HIBP when it is `on`.
- **`assertPasswordNotBreached` tests**:
  - A breached password returns `[{ code: 'VALIDATION_ERROR', message, details: { field: 'password' } }]`, with no sign of which rung caught it.
  - An acceptable password returns `[]`.

## Relationships
- **`src/modules/account/services/breached-passwords/index.ts`**: the code under test. The file imports `isInBundledBreachList`, `checkHibpRange`, `checkPasswordBreach` and `assertPasswordNotBreached` from it.
- **`@modules/users/tests/factories`** (`src/modules/users/tests/factories.ts`): supplies the shared password fixtures, which are checked against the bundled list.
- **`@tests/environment`** (`tests/support/environment.ts`): `setEnvironment` toggles `NODE_PASSWORD_BREACH_LIST` and `NODE_PASSWORD_BREACH_HIBP` per case.

## Notes
- `fetch` is mocked with `jest.spyOn(globalThis, 'fetch')`. The header says `oauth-github.test.ts` and `oauth-google.test.ts` do the same.
- The fixture-collision test exists because signup, change and reset flows run `assertPasswordNotBreached` first. A colliding fixture would fail every test that signs up with it, and the failure would look like an unrelated 422.
- `IN_LIST_PASSWORD` depends on the committed list, which `src/modules/account/scripts/refresh-breached-passwords.ts` produces. The list is described as the top ~20k entries.
- The `assertPasswordNotBreached` rejection test sets only `NODE_PASSWORD_BREACH_LIST: 'on'`. It doesn't set HIBP, since rung 1 catches the password.
- A stray comment above `afterEach` ("The saved switches, restored after every case…") refers to environment switches. The file has no code there to save them.
