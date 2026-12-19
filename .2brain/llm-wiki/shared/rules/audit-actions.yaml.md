---
source: shared/rules/audit-actions.yaml
generated_at: 2026-12-19T10:49:55.890875+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/audit-actions.yaml

## Purpose
Declares the audit actions that belong to no single module. The guards emit them for requests refused before any domain saw them, so no module could own them. The file is the source of truth for the core audit-action wire strings.

## Key elements
The file has one top-level key, `actions`. It is a list of entries with a `value` (the wire string) and a `description`. The entries are:
- `security.unauthorized`: no usable credential on a guarded route, or a stale credential on any route. It is logged and never stored as a row.
- `security.forbidden`: the caller was identified but lacked the needed permission.
- `security.rate_limit_hit`: a rate-limit budget was spent.
- `security.reauth_required`: a step-up was demanded because the caller had not proved themselves recently enough. It is recorded so that the fact "we asked" can be shown later.
- `security.token.invalid_signature`: a bearer JWT whose signature or signing key does not verify. This is only ever a forged or guessed value.
- `security.token.malformed`: a bearer or cookie value that is not a well-formed token at all. Expired or revoked sessions are not this.
- `security.api_key.revoked`: an `sk_` key presented with its correct secret after it was revoked.

## Relationships
- `shared/rules/metrics.yaml` is the only graph neighbor. This file doesn't reference it directly. One description says an expired or revoked session is "`auth.*` or a bare metric", which points to the metrics side.

## Notes
- It is not read at boot. `npm run regenerate` reads this file and writes `src/infrastructure/observability/audit-actions.generated.ts`, which types the `CoreAuditAction` union. A runtime-loaded list would widen to `string`.
- The generated constant's key is derived from `value` by uppercasing it and turning `.` into `_`. For example, `security.api_key.revoked` becomes `SECURITY_API_KEY_REVOKED`.
- After you edit this file, re-run `npm run regenerate`. Otherwise the generated TypeScript is stale.
- The token actions are for attacks on credentials with no customer behind them. Ordinary expired or revoked sessions belong to `auth.*` actions or metrics, not here.
