---
source: scripts/setup/index.ts
source_sha256: 8bab7cb8a465dd723a2a3aab5699c9b872b3f8e237dab23718947adfe1f3c53e
context_sha256: 5278caf83378d5c130e5ac6f8f7dd4695d561d9a3e393929a9f3c9aefc84f6b2
generated_at: 2026-12-14T10:32:34.901817+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/setup/index.ts

## Purpose
Entry point for `npm run setup`. It takes a fresh clone to a usable `.env` in one command. It creates `.env` from `.env-example`, fills in placeholder secrets with random values, and writes a copy of the metrics token to a file for Prometheus. It runs as a top-level script (`#!/usr/bin/env tsx`) and exports nothing.

## Key elements
- `ENV_EXAMPLE`, `ENV_FILE`, `METRICS_TOKEN_FILE`: paths under the repo root. The token file is `tmp/secrets/prometheus-metrics-token`.
- `ensureEnvironmentFile()`: copies `.env-example` to `.env` only if `.env` is missing, and returns whether it did. It uses `COPYFILE_EXCL`, so a `.env` that appears between the check and the copy is never overwritten.
- `writeSecretFile(target, content)`: creates parent directories, writes to a temp file (`<target>.tmp-<pid>`) with mode `0600`, then renames it over the target. The write is atomic.
- Top-level flow:
  1. Ensure `.env` exists.
  2. Read it.
  3. Call `fillPlaceholders(before, fillableKeys())`.
  4. Write `.env` back only if some keys were filled.
  5. Write the `NODE_METRICS_TOKEN` value to the Prometheus token file, using an empty string if the key is absent.

## Relationships
- `./environment-file`: provides `fillPlaceholders`, which returns the new content and the list of filled keys. It also provides `readEnvironmentValue`, which reads `NODE_METRICS_TOKEN` from the updated content.
- `./required-keys`: provides `fillableKeys()`, the list of placeholder secrets to fill. According to the header comment, it is derived from the enabled modules and the app-level checks, so new modules' secrets are covered automatically.
- `../modules-on-disk`: provides `REPO_ROOT`, imported as `ROOT`, which anchors all paths.

## Notes
- Re-running is safe. An existing `.env` is never replaced, and it is rewritten only when a placeholder was filled.
- The token file is written on every run, even when nothing was filled. The Prometheus container reads it through a bind mount. If the source is missing, Docker/Podman creates a directory in its place and Prometheus can't read it.
- Output lists only key names, never values.
- The script does all its work at module top level, so importing it runs it.
