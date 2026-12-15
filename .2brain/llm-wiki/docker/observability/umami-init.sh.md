---
source: docker/observability/umami-init.sh
source_sha256: 5710ab1a075a121932ac50e13445066d976b8c2a4a2cea760bca9cedd1fb92e5
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T09:55:47.649845+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/umami-init.sh

## Purpose
A one-shot POSIX shell init script for Umami (analytics). Umami has no environment variable for admin credentials and always seeds a fixed default admin account (username `admin`, password `umami`). This script waits for that account to exist, then overwrites its username and password with values from the environment and creates a default website with a known ID. The stack therefore comes up ready to log in with no manual step.

## Key elements
- **`ADMIN_ID`**: the fixed UUID (`41e2b680-648e-4b09-bcd7-3e2b10c06264`) of Umami's seeded admin user. The comment says it is stable across v2 and v3.
- **Wait loop**: polls `psql "$DATABASE_URL"` every 2 seconds until a row for `ADMIN_ID` exists in the `"user"` table.
- **Credential `UPDATE`**: sets `username` to `$UMAMI_ADMIN_USER` and `password` to a bcrypt hash of `$UMAMI_ADMIN_PASSWORD`. The hash comes from pgcrypto's `crypt(..., gen_salt('bf', 10))`. The script runs `CREATE EXTENSION IF NOT EXISTS pgcrypto` first.
- **Website `INSERT`**: adds a `"website"` row with id `$UMAMI_WEBSITE_ID`, name `$UMAMI_WEBSITE_NAME` and domain `$UMAMI_WEBSITE_DOMAIN`, owned and created by the admin. It uses `ON CONFLICT (website_id) DO NOTHING`, so reruns are idempotent and later UI edits are preserved.
- **Environment inputs**: `$DATABASE_URL`, `$UMAMI_ADMIN_USER`, `$UMAMI_ADMIN_PASSWORD`, `$UMAMI_WEBSITE_ID`, `$UMAMI_WEBSITE_NAME`, `$UMAMI_WEBSITE_DOMAIN`. All except `$DATABASE_URL` are passed to psql as `-v` variables and interpolated with `:'var'`, so they are quoted safely. The script itself sets none of them.

## Relationships
No graph neighbors. The script is self-contained. Its comments reference `.env` values, the Umami Postgres database (`umami_db_volume`) and the frontend's `data-website-id`, but no other files are linked to it in the dependency graph.

## Notes
- **First-run only.** The `UPDATE`'s `WHERE` clause matches only while the account's password is still the factory default `umami`. After the password changes, whether by this script or in the UI, later `up`s leave it alone.
- **Changing `UMAMI_ADMIN_PASSWORD` in `.env` later does not re-apply.** Change the password in the Umami UI, or reset `umami_db_volume` to start fresh.
- **`$2b$` vs `$2a$` prefix.** Umami 3 seeds a `$2b$` bcrypt hash, which pgcrypto's `crypt()` cannot read. The guard rewrites `$2b$` to `$2a$` before comparing, which is the same algorithm for a short password. The generated hash is `$2a$`, which Umami's bcryptjs verifies.
- **Fails fast.** `set -e` and `ON_ERROR_STOP=1` abort on any SQL error. The wait loop has no timeout and retries forever, hiding psql errors by sending stderr to `/dev/null`.
- **Heredoc escaping.** The heredoc is unquoted, so the shell expands `$ADMIN_ID`. The `$2b$` and `$2a$` literals are written as `\$2b\$` and `\$2a\$` to stop shell expansion.
