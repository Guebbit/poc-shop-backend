---
source: src/modules/account/frontend-links.yaml
source_sha256: cb4e5f335a35aafac1a12fdd3e2118b50e878dd96069bc4e1ad0cbd706931536
context_sha256: 41c70801c7dba335ee7d310d270b05087b8a5dbc6e74b42e5928961067e8e853
generated_at: 2026-12-14T11:30:46.791856+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/frontend-links.yaml

## Purpose
Declares the frontend URL path templates for the account module's token-based and static pages (for example email verification, password reset, and account export). Each template has a `{token}` placeholder where applicable. It keeps frontend route shapes in one declarative file instead of in code.

## Key elements
- `links` is a map of link name to path template:
  - `verify`: `verify-email/confirm#token={token}`
  - `reset`: `password-reset/confirm#token={token}`
  - `setup`: `account-setup#token={token}`. This is the first password of an account that staff created. A comment in the file says it uses the same token and endpoint as a reset, on its own page.
  - `restore`: `account-restore#token={token}`
  - `emailChange`: `email-change/confirm#token={token}`
  - `emailUndo`: `email-change/undo#token={token}`
  - `export`: `account-export` (no token)
  - `terms`: `terms` (no token)
- `staticPages` is a list that currently contains only `terms`.

## Relationships
- `shared/rules/frontend-links.generated.yaml` is the related file in the dependency graph. Its name suggests it is a generated counterpart to this file. Its contents aren't shown here, so the exact relationship isn't confirmed.

## Notes
- The tokens go in the URL fragment (`#token=...`), not in the query string.
- `terms` appears in both `links` and `staticPages`. The file doesn't say what `staticPages` is used for.
