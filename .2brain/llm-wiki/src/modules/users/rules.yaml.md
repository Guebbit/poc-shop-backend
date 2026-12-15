---
source: src/modules/users/rules.yaml
source_sha256: c28a9ae36e6369b0306dc511123f592863b45e9c882944317dc630489222fd57
context_sha256: ac5f1271228eda85c586ff402771742b49f0038ad25c4290f28e42c82e41fa42
generated_at: 2026-12-14T14:38:04.215904+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/rules.yaml

## Purpose
Holds the users module's password-hash cost settings as plain data, so the PHP counterpart can copy the same values. It is not read at boot. Running `npm run regenerate` generates a TypeScript rules file from it.

## Key elements
- `passwordHash.memoryKib: 19456`: argon2id memory cost (m), about 19 MiB.
- `passwordHash.passes: 2`: argon2id iteration count (t).
- `passwordHash.parallelism: 1`: argon2id lane count (p). The file notes that more lanes buy a defender nothing on a busy server.

These values apply to every new password hash. They follow the second argon2id profile in the OWASP Password Storage Cheat Sheet and are meant to keep a login under about 50 ms on ordinary hardware.

## Relationships
- `src/modules/users/module.ts` is the listed neighbor. The file's header says it is not read at boot, and that a generated TypeScript file is produced from it. The file does not show how `module.ts` uses the values, so that link is not documented here.

## Notes
- Edit this YAML, then run `npm run regenerate`. Do not edit the generated output by hand.
- Each stored hash carries its own parameters, so verification never depends on these values. Changing them affects only newly created hashes.
- The PHP twin copies these values, so keep the two in sync.
