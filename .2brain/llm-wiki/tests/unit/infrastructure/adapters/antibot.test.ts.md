---
source: tests/unit/infrastructure/adapters/antibot.test.ts
source_sha256: 352337d83b6ba2c6589f51f29e98eafc0d9f5af530c9515c7a81c2ac3387a6e1
context_sha256: 00157470fd49312081b930d11303899fdb45aa90402f15721c256d30810625fd
generated_at: 2026-12-14T16:12:17.801050+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/antibot.test.ts

## Purpose
Unit tests for `checkEmailPolicy` in `src/infrastructure/adapters/antibot.ts`, which resolves the `NODE_ANTIBOT_EMAIL_POLICY` setting and applies one of its three postures (off, `disposable`, `mx`). `node:dns/promises` is mocked so the `mx` tests are hermetic and need no network access.

## Key elements
- `mockedResolveMx`, `mockedResolve4`, `mockedResolve6`: `jest.fn()` stand-ins for the MX, A and AAAA lookups. Each test sets the answers it needs.
- `jest.mock('node:dns/promises', ...)`: replaces `Resolver` with a fake class whose `resolveMx`, `resolve4` and `resolve6` delegate to the mocks above. It also records every constructor `options` argument in an exported `resolverOptions` array. The adapter builds its resolver at import time, before this file's own `const`s exist, so the options are kept inside the mock.
- `dnsError(code)`: builds an `Error` carrying a Node-style `code` (`ENOTFOUND`, `ENODATA`, `ETIMEOUT`, `ESERVFAIL`).
- `describe('checkEmailPolicy')`:
  - **Default and invalid policy**: with the policy unset, a known disposable domain still returns `'ok'`. An unrecognised name (`'strict'`) rejects with an error mentioning `NODE_ANTIBOT_EMAIL_POLICY`.
  - **`disposable`**:
    - Refuses domains on the shipped blocklist and allows ordinary domains.
    - `NODE_ANTIBOT_EMAIL_ALLOWLIST` overrides the blocklist.
    - `NODE_ANTIBOT_EMAIL_DENYLIST_EXTRA` adds refused domains.
    - Performs no MX check.
  - **`mx`**:
    - Refuses disposable domains without consulting DNS.
    - Refuses NXDOMAIN (`ENOTFOUND`), a null MX (RFC 7505) even if the domain has an address, and a domain with no MX and no A/AAAA record.
    - Allows a domain with a real MX record.
    - Allows an A or AAAA fallback when MX is absent (`ENODATA`) or empty.
    - Fails open (`'ok'`) on MX `ETIMEOUT` or `ESERVFAIL`, and when the fallback lookups error without finding an address.
- `describe('the MX lookup')`: reads the recorded options through `jest.requireMock` and asserts the resolver was built with `{ timeout: 2000, tries: 1 }`, because the lookup runs inside a signup request.

## Relationships
- Imports `checkEmailPolicy` from `src/infrastructure/adapters/antibot.ts` (via the `@infrastructure` alias). That is the only unit under test; its `'ok'` / `'refused'` results are asserted.
- Imports `setEnvironment` from `tests/support/environment.ts` (via the `@tests/environment` alias) to set or unset `NODE_ANTIBOT_EMAIL_POLICY`, `NODE_ANTIBOT_EMAIL_ALLOWLIST` and `NODE_ANTIBOT_EMAIL_DENYLIST_EXTRA`.

## Notes
- The policy is read fresh on each call, so there is no memoised state to reset. The file does not restore environment variables itself; the header comment says each test "only has to restore the env vars it touched".
- `beforeEach` makes `mockedResolveMx` reject with "resolveMx should not have been called", so any unconfigured DNS access fails loudly. `afterEach` resets all three mocks.
- The `mx` cases show the fail-open rule: a lookup failure that is not a definitive "no such domain" or "no records" answer is treated as unknown, not refused.
