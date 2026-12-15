---
source: src/modules/users/password-hash.ts
source_sha256: a82aec4568121da256a79d601cce5690efdb1348df5c29abf9696cdfd4459594
context_sha256: e7aa482dd173fa50038f9767978d01f71950c6336535090e3fca3fd5a4a38f2c
generated_at: 2026-12-14T14:36:45.130067+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/password-hash.ts

## Purpose
Password hashing for the users module using argon2id from `node:crypto` (Node 24.7+). Node supplies only the primitive, so this file adds the salt, PHC-string encoding for storage, and constant-time comparison. It avoids a third-party dependency and has no 72-byte input limit.

## Key elements
- `hashPassword(password)` — async. Generates a 16-byte random salt and derives a 32-byte tag with the configured cost. It uses the callback form of `argon2` (promisified), which runs on the threadpool. Returns a PHC string `$argon2id$v=19$m=…,t=…,p=…$<salt>$<hash>` (base64, no padding).
- `hashPasswordSync(password)` — same output via `argon2Sync`. Intended only for the import-time unknown-email decoy hash.
- `verifyPassword(password, stored)` — parses `stored` with a PHC regex and re-derives using the parameters and salt embedded in it. Compares with `timingSafeEqual` after a length check. Returns `false` if `stored` isn't an argon2id v=19 PHC string.
- Internal helpers: `parametersFor` builds the Node argon2 options object, `encode` serialises a PHC string, and `PHC_PATTERN` defines the accepted format.
- Cost constants `memoryKib`, `passes` and `parallelism` come from `passwordHashCost` in `./rules.generated`. This is generated from `rules.yaml`, which the PHP twin also reads. Parallelism is one lane.

## Relationships
- Tested by `src/modules/users/tests/unit/password-hash.test.ts` and `src/modules/users/tests/unit/password-hash-conformance.test.ts`.
- `src/modules/users/tests/unit/schema-contract.test.ts`, `src/modules/users/friends/account.ts` and `src/modules/users/model.ts` are graph neighbors. The file content shows no direct interaction with them.

## Notes
- Stored hashes carry their own parameters, so `verifyPassword` is unaffected by later changes to the cost constants in `rules.yaml`.
- `verifyPassword` runs the full argon2 derivation only if the stored string matches the pattern. Malformed values return `false` immediately.
- The PHC pattern accepts only `v=19` and argon2id.
- The "conformance" test and the PHP twin in the comments suggest the hash format is shared across implementations. The file itself doesn't show how.
