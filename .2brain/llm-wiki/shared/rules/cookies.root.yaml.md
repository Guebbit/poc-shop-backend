---
source: shared/rules/cookies.root.yaml
source_sha256: 7026fbcf32d2554ba8f328b2a75d2208b01536a6f46a71341a326ed3aeece7fd
<<<<<<< HEAD
context_sha256: 55a14df07cd20a857b5d320f4220d773b7509b5b581ee6e2db8d8a020a479e9c
generated_at: 2026-12-14T10:39:31.832293+00:00
=======
context_sha256: a6ad2d03598f882db19ff6a78630576ff669261fe59850c840b8f1e35f2148db
generated_at: 2026-12-19T06:10:16.543375+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# shared/rules/cookies.root.yaml

## Purpose
<<<<<<< HEAD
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
=======
Declares the cookies the backend sets that no module owns: the session cookie and the `isAuth` sign-in hint. It is the single source for each cookie's name, lifetime and secrecy. The code that sets the cookies reads it, and so does the log scrubber (for the `secret` ones). `docs/understand/data-protection.md` links to it, and the paired frontend uses the same format for what it stores itself.

## Key elements
Each entry under `cookies:` is keyed by a camelCase row id, which is also the frontend's translation key for the purpose text. Fields used: `name`, `setter`, `kind`, `purpose`, `necessity`, `secret`, `lifetime`.

- **`session`**
  - Name `__Host-session`, set by the backend, `necessary`, `secret: true`, lifetime `sessionTier`.
  - It is httpOnly. In `jwt` mode it holds the refresh token, and in `cookie` mode it holds the session id.
  - Its name is also the contract's `cookieAuth.name`, and a cross-cutting test keeps the two equal.
- **`isAuth`**
  - Name `isAuth`, `necessary`, `secret: false`, lifetime `sessionTier`.
  - It is a signed-in flag, not a credential. It is set beside the session cookie with the same lifetime. The frontend only reads it and clears it at sign-out.

## Relationships
- `src/modules/account/cookies.yaml`: a module that sets cookies declares them in its own `cookies.yaml`. This file holds only the rows no module owns. The header names this file as the source of the module-level format.
- `shared/rules/cookies.generated.yaml`: the neighbor list shows it as related. Its contents aren't visible here, so this page doesn't describe how the two connect.

## Notes
- Log redaction is `log-redaction.yaml` UNION every `secret: true` name here. The twin (the paired frontend/backend counterpart) must apply the same rule.
- The session cookie's `cookieAuth` role means the kernel and the root contract read it.
>>>>>>> core
