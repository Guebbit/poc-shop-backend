---
source: shared/rules/audit-actions.yaml
generated_at: 2026-12-14T10:38:33.370769+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/audit-actions.yaml

## Purpose
Declares the audit actions that belong to no single module. The guards emit them for requests refused before any domain saw them, so no module could own them. It is the source list for `CoreAuditAction`.

## Key elements
Top-level `actions:` list. Each entry has a `value` (the wire string) and a `description`. The constant's key is derived from the value: uppercase, with `.` replaced by `_`.

- `security.unauthorized`: no usable credential on a guarded route, or a stale credential on any route. Logged, never stored as a row.
- `security.forbidden`: the caller was identified but lacked the required permission.
- `security.rate_limit_hit`: a rate-limit budget was spent.
- `security.reauth_required`: a step-up was demanded because the caller held the key but had not proved themselves recently enough. It is recorded so the challenge can be shown to have been applied.
- `security.token.invalid_signature`: a bearer JWT whose signature or signing key does not verify. This means a forged or guessed value.
- `security.token.malformed`: a bearer or cookie value that is not a well-formed token of the expected kind.
- `security.api_key.revoked`: an `sk_` key presented with its correct secret after it was revoked.

## Relationships
- `docs/reference/permission-vocabulary.md` is the related reference doc in the dependency graph. This file does not say how the two connect.

## Notes
- This file is not read at boot. `npm run regenerate` reads it and writes `src/infrastructure/observability/audit-actions.generated.ts`, because the strings type the `CoreAuditAction` union and a runtime-loaded list would widen it to `string`. Edit the YAML, then run `npm run regenerate`.
- Expired or revoked customer sessions are not logged under `security.token.*`. Those are `auth.*` or a bare metric.
- `security.api_key.revoked` applies only when the secret is correct. The file does not say which action covers a wrong secret.
