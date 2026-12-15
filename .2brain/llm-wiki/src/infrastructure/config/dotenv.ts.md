---
source: src/infrastructure/config/dotenv.ts
source_sha256: ff7cf74f2aac57f7a94decc761a628b0f70883c1182262458bafa9a11d0736f1
context_sha256: 0bd89d31758fe44192525229f26cb43f0ec841d02f7889e00eea157ab9b934ce
generated_at: 2026-12-15T06:03:46.972126+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/dotenv.ts

## Purpose
A side-effect-only module that loads `.env` from the working directory into `process.env` and then tells the config store to re-read the environment. Entry points import it first so the store never freezes a snapshot of `process.env` that lacks `.env` values.

## Key elements
- `import 'dotenv/config'`: loads `.env` into `process.env`. It skips keys the shell has already set, so it never overrides them.
- `refreshEnvironment()` (imported from `./store`): called once at module load. It takes the environment again in case the store read `process.env` before `.env` was loaded.
- The file has no exports.

## Relationships
- `src/infrastructure/config/store.ts`: provides `refreshEnvironment`, which this file calls after loading `.env`.
- `src/app.ts` and the scripts and scenarios in the graph (`scenarios/apply.ts`, `scenarios/run-live.ts`, `scripts/db/*`, `scripts/ops/*`, and others): these entry points are its neighbors in the dependency graph. The header comment says entry points import this module first, for its side effect.

## Notes
- Import order matters. It should be the first import in an entry point, though the `refreshEnvironment()` call covers the case where the store was already read.
- Shell-set variables win over `.env` values.
- The header points to `docs/operate/configuration.md#read-once-override-on-top` for the configuration model.
