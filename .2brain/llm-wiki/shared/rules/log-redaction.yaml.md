---
source: shared/rules/log-redaction.yaml
source_sha256: 550e3103ce3b2ee8c4eb23b66c976c34c21b8bcb785cd98f8f7b298babc79db1
context_sha256: 81885b06124ef1d2b8bac58894c6dab4f2ce21e469b5ec9811bb854f5f078255
generated_at: 2026-12-14T10:40:04.041112+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/log-redaction.yaml

## Purpose
Declares which field names a log line or trace span must never carry in clear. Keys are compared after normalisation (lowercased, `_` and `-` dropped), so one entry covers every spelling (`new_password`, `newPassword`, `new-password`).

## Key elements
- `sensitiveFields`: exact credential names (passwords, tokens, `authorization`, `cookie`, `set-cookie`, `x-api-key`, `otp`, `jwt`, `secret`, `api_key`, `private_key`, card data, `ssn`, and similar). Values are replaced with a marker, never hashed-and-kept. Short generic names (`key`, `linkurl`, `challenge`, `verifier`, `iban`) are listed here as exact matches only.
- `sensitiveKeyFragments`: substrings that mark a key as secret: `password`, `secret`, `token`, `signature`, `otpauth`, `backupcode`. They catch spellings like `resetToken`, `webhookSecret`, `x-hub-signature`.
- `personalFields`: personal data (`email`, `ip`, `phone`, `street`, `zip`, `fullname`). These are not credentials, so the log mode `NODE_LOG_PERSONAL_FIELDS` decides whether they are hashed, redacted or left plain.
- `traceUrlSecrets`: query parameters no trace span may carry (`code`, `state`, `email`).

## Relationships
- `shared/rules/cookies.generated.yaml`: its `secret: true` rows are not repeated here. Redaction is this file's lists UNION those rows, and the "twin" implementation does the same.
- `shared/rules/semantic-log-names.yaml`: no interaction is visible in this file's content.

## Notes
- `key` is deliberately an exact-name entry. As a substring it would hide `idempotencyKey`, `statusCode` and `linkCount`.
- `code` and broad `code|key|link` patterns are deliberately kept out of the fragments, because `code` is the first thing a debugger reads. `code` is hidden only in trace URL query parameters, via `traceUrlSecrets`.
- `traceUrlSecrets` sits beside the other two lists, which also hide query values. A name already in `sensitiveFields` or `sensitiveKeyFragments` needs no entry there.
- A mail recipient is logged as `email`. `to` stays readable because it is the transition and diff key (`{ from, to }`).
- Credentials and personal data are kept in separate lists on purpose.
