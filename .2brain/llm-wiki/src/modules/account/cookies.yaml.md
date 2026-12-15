---
source: src/modules/account/cookies.yaml
source_sha256: 0e1e41889fa4dc00c00221e4415824b1e707ecb9a2a7059e209922a4f334d44a
context_sha256: 55a14df07cd20a857b5d320f4220d773b7509b5b581ee6e2db8d8a020a479e9c
generated_at: 2026-12-14T11:29:44.316276+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/cookies.yaml

## Purpose
Declarative registry of the cookies the account module sets. Each entry records the cookie's name, who sets it, its purpose, whether it is necessary, whether its value is secret, and its lifetime. It covers the persistent "device" sign-in cookie and the short-lived cookies used for a sign-in-with-a-provider (OAuth) round trip.

## Key elements
All entries sit under the top-level `cookies:` key. Every one has `setter: backend`, `kind: cookie`, `necessity: necessary`, and a `__Host-` prefixed name.

- `device` (`__Host-device`): up to five HMAC tokens, one per account, tied to the account's email under a server secret. It is httpOnly and host-bound. It lasts 180 days (`maxAgeMs: 15552000000`) and is renewed by every successful login. It lets the owner's browser keep signing in while a guesser has used up the failure budget. Secret.
- `oauthState` (`__Host-oauth_state`): the CSRF state of a provider sign-in in flight. Secret, 5 minutes.
- `oauthVerifier` (`__Host-oauth_verifier`): the PKCE verifier of the same attempt. Secret, 5 minutes.
- `oauthContinue` (`__Host-oauth_continue`): the page to return to after the provider redirects back. Not secret (a path), 5 minutes.
- `oauthLocale` (`__Host-oauth_locale`): the language the visitor was using when the attempt began. Not secret (a language code), 5 minutes.
- `oauthLink` (`__Host-oauth_link`): the link attempt, set only when a signed-in account connects a provider. Secret, 5 minutes.
- `oauthMfaChallenge` (`__Host-oauth_mfa_challenge`): the second-factor step of a provider sign-in. It carries the login challenge across the redirect instead of in the URL. Secret, `lifetime: challenge`.
- `oauthDeletionChallenge` (`__Host-oauth_deletion_challenge`): the restore-a-pending-deletion step of a provider sign-in. It carries the claim check across the redirect instead of in the URL. Secret, `lifetime: challenge`.

## Relationships
- `shared/rules/cookies.generated.yaml` is the related shared rules file. Its name suggests it is generated, but this file's content doesn't show how the two are connected.

## Notes
- The five provider sign-in cookies (state, verifier, continue, locale, link) share one 300000 ms lifetime. A comment says this is long enough to pick an account at the provider and short enough to bound reuse. The callback clears them.
- The two challenge cookies use `lifetime: challenge` instead of `maxAgeMs`. Their lifetime is read off the challenge, not set in this file.
- `secret: false` is deliberate for `oauthContinue` and `oauthLocale`. A comment says they are kept readable in logs on purpose.
- `oauthLink` is only set when a signed-in account connects a provider, so it won't appear in ordinary sign-ins.
