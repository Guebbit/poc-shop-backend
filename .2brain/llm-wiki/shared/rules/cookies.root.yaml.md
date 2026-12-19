---
source: shared/rules/cookies.root.yaml
source_sha256: 7026fbcf32d2554ba8f328b2a75d2208b01536a6f46a71341a326ed3aeece7fd
context_sha256: 55a14df07cd20a857b5d320f4220d773b7509b5b581ee6e2db8d8a020a479e9c
generated_at: 2026-12-19T10:50:21.347126+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/cookies.root.yaml

## Purpose
Declares the cookies the backend sets that no module owns: the session cookie and the `isAuth` sign-in hint. It is the single source for each cookie's name, lifetime and secrecy. The code that sets the cookies reads it, and so does the log scrubber. `docs/understand/data-protection.md` links here.

## Key elements
- `cookies` is a map keyed by camelCase row id. The key is also the frontend's translation key for the purpose text.
- `session` has the name `__Host-session`, `necessity: necessary`, `secret: true` and `lifetime: sessionTier`.
  - It holds the refresh token in `jwt` mode and the session id in `cookie` mode.
  - It is httpOnly and not readable by script.
  - Its name is also the contract's `cookieAuth.name`.
- `isAuth` has the name `isAuth`, `necessity: necessary`, `secret: false` and `lifetime: sessionTier`.
  - It is a signed-in flag, not a credential.
  - It is set beside the session cookie with the same lifetime.
  - The frontend only reads it and clears it at sign-out.
- Each row has these fields: `name`, `setter` (`backend` for both rows), `kind` (`cookie`), `purpose`, `necessity`, `secret` and `lifetime`.

## Relationships
- `shared/rules/cookies.generated.yaml` is the neighbor file. The header names this file as the source of that generated file. The file's content doesn't show how the two are produced or merged.
- The kernel and the root contract's `cookieAuth` read the `session` row.
- The frontend shell reads the `isAuth` row.
- The log scrubber redacts every name with `secret: true`, and the twin implementation must do the same.

## Notes
- A cross-cutting test keeps the `session` name equal to the contract's `cookieAuth.name`. Change both together.
- Setting `secret: true` on a row adds that cookie to log redaction.
- Cookies owned by a module are declared in that module's own file, not here.
