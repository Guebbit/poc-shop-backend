---
source: tests/unit/scripts/docker/backup-secret-file.test.ts
source_sha256: ab85133c7126197081fff163cafae5992b14fa340006649d51d6d4bfecfde6e3
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T16:42:32.081150+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/docker/backup-secret-file.test.ts

## Purpose
Unit tests for how `docker/backup/common.sh` resolves the heartbeat token from `BACKUP_HEARTBEAT_TOKEN_FILE`. The script is sourced by real bash (via `spawnSync`) rather than being reimplemented in JS, because the point is how it behaves under `set -e`: an unreadable named file must end the process, not log and continue. The rules mirror those of `secret-files.ts`.

## Key elements
- `COMMON` — absolute path to `docker/backup/common.sh`, resolved from `__dirname`.
- `sandbox` — per-test temp directory (`mkdtempSync` in `beforeEach`, removed in `afterEach`) that holds the token files.
- `resolveToken(variables)` — runs `bash -c 'source common.sh; printf "|%s|" "$HEARTBEAT_TOKEN"'` with an environment of only `PATH` plus the given variables. The token is wrapped in bars so trailing newlines are visible in `stdout`.
- `tokenFile(content)` — writes exact bytes to `<sandbox>/token` and returns the path.
- Test cases under `describe('BACKUP_HEARTBEAT_TOKEN_FILE')`:
  - The file is read and wins over `BACKUP_HEARTBEAT_TOKEN`.
  - Exactly one trailing newline is dropped (`'token\n\n'` gives `|token\n|`).
  - A CRLF ending counts as one newline (`'token\r\n'` gives `|token|`).
  - An empty file leaves the plain variable in effect.
  - A missing file gives a non-zero exit status and `stdout` that names the file. The plain variable does not stand in (`|plain|` is absent).

## Relationships
None in the dependency graph. The file imports only Node built-ins (`node:child_process`, `node:fs`, `node:os`, `node:path`) and uses the global test functions (`describe`, `it`, `expect`, `beforeEach`, `afterEach`).

## Notes
- It requires `bash` on `PATH`. The child environment is deliberately minimal, so only the variables passed to `resolveToken` reach the script.
- The missing-file test checks `stdout`, not `stderr`, for the file name. The error message therefore has to be written to stdout.
- The script reads `HEARTBEAT_TOKEN` after sourcing. The assertions show that it is populated from `BACKUP_HEARTBEAT_TOKEN` or the file.
