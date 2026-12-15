---
source: scenarios/support/development-doubles.ts
source_sha256: b19520daf6535563246a9ece832d6d70317e6bc724f44b717d67d40e07af2c2c
context_sha256: 7af874d4b443b06f55609a212bea2e4c497087a2b73e92b92526590b9651ccab
generated_at: 2026-12-14T10:08:44.333409+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/support/development-doubles.ts

## Purpose
The entry point that development processes load to get test doubles (fake payment provider, mail log, OAuth stand-in) wired in before serving. Production has none of these in `src/` or its image, so this file is the only way they enter a process. On import it loads `.env`, applies defaults for three variables, and registers the doubles.

## Key elements
- **Side-effect import of `@infrastructure/config/dotenv`**: loads `.env` first, so "unset" checks see `.env` values too.
- **`DEV_DEFAULTS`**: a read-only map of defaults:
  - `NODE_PAYMENT_PROVIDER=fake`
  - `NODE_MAIL_TRANSPORT=log`
  - `NODE_PSEUDONYM_KEY=<fixed hex key>`

  The key is deliberately non-secret and fixed so digests stay stable between runs.
- **Defaults loop**: sets each variable only if it is missing or blank.
- **`refreshEnvironment()`** (from `@infrastructure/config/store`): re-snapshots the environment so the config store sees the defaults.
- **`registerDoubles()`** (from `./doubles/register`): registers the doubles in the registries the application resolves from.
- **`registerModuleDevelopmentDoubles()`** (from `./doubles/development.generated`): registers each module's own `<module>/development.ts` doubles, collected by `npm run regenerate`.

## Relationships
- `src/infrastructure/config/dotenv.ts`: imported for its side effect of reading `.env`. It also tells the config store that it did.
- `src/infrastructure/config/store.ts`: provides `refreshEnvironment`, which is called after the defaults are set because the store snapshots the environment only once.
- `scenarios/support/doubles/register.ts`: provides `registerDoubles`, called at module load.
- `scenarios/apply.ts` and `scenarios/run-server.ts`: neighbors in the graph. The header says the `demo` and `scenario:apply` entry points load this file via a static import, each forcing its own environment. The file's content does not show which of these two files does the import.

## Notes
- All work happens at import time and the file has no exports, so order matters. The `.env` load must come first, then the defaults, then `refreshEnvironment()`, then registration.
- The file imports no module directly. Per-module doubles arrive only through the generated `development.generated` file, so run `npm run regenerate` to pick up new ones.
- Existing non-blank environment values always win over `DEV_DEFAULTS`.
- Processes with `NODE_ENV=development` load this file through a separate app-level loader at boot, as described in the file's header comment.
