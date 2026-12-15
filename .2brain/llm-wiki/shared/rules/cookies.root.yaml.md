---
source: shared/rules/cookies.root.yaml
source_sha256: 7026fbcf32d2554ba8f328b2a75d2208b01536a6f46a71341a326ed3aeece7fd
context_sha256: 55a14df07cd20a857b5d320f4220d773b7509b5b581ee6e2db8d8a020a479e9c
generated_at: 2026-12-14T10:39:31.832293+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/cookies.root.yaml

## Purpose
Single source of truth for the cookies the backend sets that no module owns: the session cookie and the sign-in hint cookie. The code that sets them reads the name and lifetime from here, and the log scrubber reads the `secret` ones. `docs/understand/data-protection.md` links to it. Modules that set their own cookies declare them in their own `cookies.yaml`.

## Key elements
Top-level `cookies:` map. Each key is a camelCase row id, which is also the frontend's translation key for the purpose text. Each row has `name`, `setter`, `kind`, `purpose`, `necessity`, `secret` and `lifetime`.

- `session`
  - Cookie name is `__Host-session`.
  - Holds the refresh token in `jwt` mode and the session id in `cookie` mode.
  - httpOnly and never readable by script.
  - `necessity: necessary`, `secret: true`, `lifetime: sessionTier`.
  - Its name is also the root contract's `cookieAuth.name`.
- `isAuth`
  - Cookie name is `isAuth`.
  - A signed-in flag for the frontend, not a credential.
  - The frontend only reads it and clears it at sign-out.
  - Set beside the session cookie with the same lifetime.
  - `necessity: necessary`, `secret: false`, `lifetime: sessionTier`.

## Relationships
- `shared/rules/cookies.generated.yaml` is the neighbor in the dependency graph. The header names this file as that file's source (`shared/rules/cookies.root.yaml` is this file's source). The generated file is therefore derived from this one and should not be edited directly. The header does not say what else it contains.

## Notes
- Log redaction is the union of `log-redaction.yaml` and every `secret: true` name here. The twin implementation must do the same.
- A cross-cutting test keeps the `session` cookie name equal to the contract's `cookieAuth.name`.
- The header says the paired frontend has its own file in the same format for what it stores itself.
- `lifetime` is a symbolic value (`sessionTier`), not a duration.
