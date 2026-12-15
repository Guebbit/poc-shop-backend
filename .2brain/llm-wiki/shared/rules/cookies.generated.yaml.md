---
source: shared/rules/cookies.generated.yaml
source_sha256: eba0ffe6be6732ea6bbde834cc754cc32b27ae9f59862c560f90cfa1c0f0e0aa
context_sha256: c4abd2173492cc379f63299d1f025f99b1927438d8b9f4857ffad0a1d67654a8
generated_at: 2026-12-14T10:39:21.978800+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/cookies.generated.yaml

## Purpose

A generated, read-only catalogue of every cookie the backend sets. The header says it is produced by `npm run regenerate` from `shared/rules/cookies.root.yaml` plus every module's `cookies.yaml`, so it must not be edited by hand. The code that sets each cookie reads its name and lifetime from here, and the log scrubber reads the `secret` entries. `docs/understand/data-protection.md` links to it.

## Key elements

Each entry under `cookies:` is keyed by a camelCase row id, which is also the frontend's translation key for the `purpose` text. Fields per entry: `name`, `setter` (all `backend`), `kind` (all `cookie`), `purpose`, `necessity` (all `necessary`), `secret` (bool), and either `lifetime` or `maxAgeMs`.

- `session` (`__Host-session`): the credential. It holds the refresh token in `jwt` mode and the session id in `cookie` mode. Secret, `lifetime: sessionTier`.
- `isAuth`: a non-secret signed-in hint that the frontend reads and clears at sign-out. Same lifetime as `session`.
- `device` (`__Host-device`): up to five HMAC tokens, one per account. Secret, `maxAgeMs: 15552000000` (180 days, renewed by each successful login).
- `oauthState`, `oauthVerifier`, `oauthLink`: secret cookies for the provider sign-in attempt (CSRF state, PKCE verifier, account link). `maxAgeMs: 300000` (5 minutes).
- `oauthContinue`, `oauthLocale`: non-secret return page and language, 5 minutes. The file comment says they are kept readable in logs on purpose.
- `oauthMfaChallenge`, `oauthDeletionChallenge`: secret, `lifetime: challenge`. They last as long as the challenge they carry, which is read off the challenge rather than from this file.

## Relationships

- `shared/rules/cookies.root.yaml` is the source for the rows that no module owns (`session`, `isAuth`). This file is regenerated from it.
- `src/modules/account/cookies.yaml` is a per-module source. The header says every module's `cookies.yaml` is merged in, so it is an input here. The `device` and `oauth*` rows are probably the account module's, but this file does not say so.
- `shared/rules/log-redaction.yaml`: log redaction is that file's names UNION the `secret: true` names here. The header says the twin must do the same.

## Notes

- Edit the sources and regenerate. Direct edits will be overwritten.
- `session.name` must equal the root contract's `cookieAuth.name`, and a cross-cutting test keeps the two equal.
- `secret: true` is what puts a cookie in log redaction, so a new sensitive cookie must set it.
- Lifetimes come in two forms. `lifetime` is a symbolic name (`sessionTier`, `challenge`) and `maxAgeMs` is a literal number of milliseconds.
