---
source: src/infrastructure/config/store.ts
source_sha256: d62104e72ebf6a06005afc8195f012b2dedc360a28b938e4ab03f5f0e4bfc973
context_sha256: 3e4add2c8c81b9066a48768aaabe828ad3db87635c317205a2707e5a07bfaefb
generated_at: 2026-12-14T10:56:09.367450+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/store.ts

## Purpose
The single place where the process environment is read and the single place it can be overridden. It takes a frozen snapshot of `process.env` on first read, layers overrides on top, resolves `NODE_X_FILE` secret-file variables, and caches the merged result. State is kept on `globalThis`, so a `jest.resetModules()` re-import still sees the same store. Config slices read from here instead of touching `process.env`.

## Key elements
- `Environment` / `EnvironmentOverrides` — readonly name-to-value record types. In overrides, `undefined` means "unset this variable".
- `currentEnvironment()` — returns the effective environment: snapshot plus overrides, with secret files resolved via `resolveSecretFiles`. The result is frozen and cached, and the same object is returned until the version changes.
- `environmentVersion()` — a counter bumped on every change. Slices use it to tell when their parsed copy is stale.
- `refreshEnvironment()` — discards the snapshot so the next read re-captures `process.env`, and bumps the version. Intended for `.env` loading.
- `overrideEnvironment(entries)` — sets overrides and returns an undo function that restores each named variable's previous override state.
- `installEnvironment(entries)` — same as `overrideEnvironment` but discards the undo. This is what `createApp({ env })` uses.
- `markEnvironmentOverrides()` — records the current overrides as the state a reset returns to.
- `resetEnvironmentOverrides()` — restores the overrides to the last mark, or to none if no mark was set.

## Relationships
- Imports `resolveSecretFiles` from `./secret-files` and applies it each time the merge is rebuilt.
- The file's own docs name `defineConfig` (`define.ts`) as the consumer. Slices ask it for the environment and use `environmentVersion()` to invalidate their parsed copies.
- The module docs say `createApp({ env })` installs overrides through `installEnvironment`, and that the test helpers use `overrideEnvironment`, `markEnvironmentOverrides` and `resetEnvironmentOverrides`. `src/app.ts` and the `scenarios/` files are the likely callers, but the file itself does not show which neighbors call which function.
- `refreshEnvironment` is described as being for `.env` loading, which fits the neighboring `dotenv.ts`.

## Notes
- The snapshot is taken at the first read. Later changes to `process.env` are not seen unless `refreshEnvironment()` is called.
- Resolved secret-file values live only in the merged environment and are never written back to `process.env`. Secret files are resolved after overrides, so an override can point at a file.
- An override of `undefined` hides the snapshot's value, so "no override" and "overridden to unset" are different states. Undo functions restore each name's exact prior state.
- `resetEnvironmentOverrides` refills the overrides Map in place rather than replacing it, because earlier undo functions hold that same Map.
- The state is stored under `Symbol.for('boilerplate-node-backend.config.store')` on `globalThis`.
- `installEnvironment` has no way back, because an app has no "afterwards".
