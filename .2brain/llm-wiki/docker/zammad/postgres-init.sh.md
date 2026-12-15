---
source: docker/zammad/postgres-init.sh
source_sha256: 3dd4f4b5c3de7773e8a608e0b250e1bd1cffef7e934fe78d0404145d0a10d678
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T09:56:25.216374+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/zammad/postgres-init.sh

## Purpose
Init script for the `zammad-postgres` container. It creates a plain (non-superuser) login role for Zammad and a database owned by that role. The postgres image runs it only once, when it initialises an empty data directory, so it never runs again against existing data.

## Key elements
- `abort()`: prints a message plus a recovery hint (correct the value, remove the `zammad-postgres-data` volume, start again) and exits 1. initdb has already run, so a bad value can't be fixed by simply restarting.
- Pre-flight checks:
  - `ZAMMAD_DB_PASS_FILE` must be a readable file.
  - `ZAMMAD_DB_USER` must differ from `POSTGRES_USER`.
  - `ZAMMAD_DB` must not be `postgres`, `template0` or `template1`.
- `psql` call: connects as `POSTGRES_USER` to `POSTGRES_DB` (falling back to `POSTGRES_USER`) with `ON_ERROR_STOP=1`. It passes `role`, `pass` and `db` as psql variables, then runs a quoted heredoc:
  - `CREATE ROLE :"role" LOGIN PASSWORD :'pass';`
  - `CREATE DATABASE :"db" OWNER :"role";`

## Relationships
No graph neighbors; the file is self-contained. It relies on the postgres image's `POSTGRES_USER` and `POSTGRES_DB` environment variables and its init-on-empty-data-directory behavior.

## Notes
- Inputs are `ZAMMAD_DB`, `ZAMMAD_DB_USER` and `ZAMMAD_DB_PASS_FILE`. The password comes from a secret file, not from an environment value.
- Identifiers and the password go in as psql variables (`:"…"` for identifiers, `:'…'` for the literal), so psql does the quoting and no shell quoting reaches the SQL.
- The password is read with `tr -d '\r\n'`, which strips all CR and LF characters, not just one trailing newline.
- The role is deliberately not a superuser. The comments say Zammad owns its database and uses the built-in plpgsql, so it needs no superuser capability.
- `set -o errexit` and `set -o pipefail` are enabled. The script does not set `nounset`, which is why `ZAMMAD_DB_PASS_FILE` is read with `:-`. `ZAMMAD_DB_USER` and `ZAMMAD_DB` are expanded without a default.
- To change a rejected value after a failed init, the script says to remove the `zammad-postgres-data` volume and start again.
