---
source: scripts/contracts/authorization-bundle.ts
generated_at: 2026-12-14T10:14:40.489064+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/authorization-bundle.ts

## Purpose
A `tsx` script that generates `shared/authorization-keys.generated.yaml`, the committed authorization bundle every backend reads at boot. It assembles the file from one `authorization.yaml` fragment per module plus root and kernel residual files. It is run via `npm run regenerate`. With `--check` it asserts the committed file is not stale.

## Key elements
- `OUTPUT_FILE`: path to `shared/authorization-keys.generated.yaml` under `REPO_ROOT`.
- `PREFERRED_ORDER`: the section order of the original hand-written file (`products`, `cart`, `orders`, … `api-keys`, `observability`). It is kept so a PHP port's diff stays small. `core` sits between `locales` and `users`.
- Top-level `writeOrCheck(...)` call: runs on import and does the work. It passes `OUTPUT_FILE`, the result of `assembleAuthorizationKeys({...})`, the label `'its fragments'`, and the regenerate command `'npm run regenerate'`.
- `assembleAuthorizationKeys` options:
  - `rootFile`: `shared/contracts/authorization-keys.root.yaml`, holding rules no module owns.
  - `kernelFile`: `shared/contracts/authorization-keys.kernel.yaml`, holding app-level rules and sets that belong to `core`.
  - `modulesRoot`: `MODULES_ROOT`.
  - `preferred`: `PREFERRED_ORDER`.

## Relationships
- `./authorization-assembly`: provides `assembleAuthorizationKeys`, which builds the content from the fragments. The "reads only fragments that exist" guarantee is checked there.
- `./generated-file`: provides `writeOrCheck`, which writes the file or, under `--check`, compares it to what is committed.
- `../modules-on-disk`: provides `REPO_ROOT` and `MODULES_ROOT`, used for path resolution and module discovery.

## Notes
- Rules and sets, and any verbs a module declares itself, live in that module's `authorization.yaml`, so a module's rules disappear when the module is deleted.
- The bundle is deliberately not in `scripts/contracts/bundle-registry.ts`. There, `shared` means the paired frontend holds a copy. This file is shared with a PHP twin in a repository this one cannot access and has no pairing test for.
- `PREFERRED_ORDER` is a preference, not a registry. See `scripts/contracts/section-order.ts`.
- Docs: `scripts/contracts/fragments.ts` (in place of the missing `docs/build/contract-fragmentation.md`, referenced in the file header as `#the-seven-bundles`) and `docs/understand/authorization.md#where-it-lives`.
