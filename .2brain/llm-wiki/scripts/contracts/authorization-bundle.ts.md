---
source: scripts/contracts/authorization-bundle.ts
source_sha256: 72786da2e941da936fdb6f3828fd6d8801d3bafe6fb2e01ca880dd34a7f889ca
context_sha256: 78313a35b7a30ccdf6f1a5a0e6d085c8bf9b643a0038ea9d88ecfb357d3415ce
generated_at: 2026-12-15T05:56:08.900663+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/authorization-bundle.ts

## Purpose
A `tsx` script (run via `npm run regenerate`) that produces `shared/authorization-keys.generated.yaml`, the authorization-keys bundle every backend reads at boot. It assembles the bundle from one fragment per module (`authorization.yaml`) plus a root residual file for app-level rules, so a module's rules disappear when the module is deleted.

## Key elements
- `OUTPUT_FILE`: the path `<REPO_ROOT>/shared/authorization-keys.generated.yaml`.
- `PREFERRED_ORDER`: the section order of the original hand-written file (`products`, `cart`, `orders`, … `api-keys`, `observability`). `core` sits between `locales` and `users`. It exists to keep a PHP port's diff of this file small. It is a preference, not a registry.
- The top-level `writeOrCheck(...)` call, which runs on import. It passes the output of `assembleAuthorizationKeys({...})` with these inputs:
  - `rootFile`: `shared/contracts/authorization-keys.root.yaml`, which holds everything no module owns.
  - `kernelFile`: `shared/contracts/authorization-keys.kernel.yaml`, which holds the app-level rules and sets that belong to `core` and not to one module.
  - `modulesRoot`: `MODULES_ROOT`.
  - `preferred`: `PREFERRED_ORDER`.
  - The last two arguments are the label `'its fragments'` and the regenerate command `'npm run regenerate'`.

## Relationships
- `./authorization-assembly`: provides `assembleAuthorizationKeys`, which does the assembly. It also checks that only existing fragments are read.
- `./generated-file`: provides `writeOrCheck`, which writes the file. Under `--check` it compares the file to the committed version instead and fails if it is stale.
- `../modules-on-disk`: provides `REPO_ROOT` and `MODULES_ROOT`, the paths used to locate the output, the root and kernel files, and the module fragments.

## Notes
- This bundle is deliberately not in `scripts/contracts/bundle-registry.ts`. There, `shared` means the paired frontend holds a copy. This file is shared with a PHP twin, a repository this one cannot access and has no pairing test for.
- The `--check` mode still asserts the committed file isn't stale, like every registry bundle.
- There is no exported API. The file does its work as a side effect when run.
- The header comment points to `scripts/contracts/fragments.ts#the-seven-bundles` and `docs/understand/authorization.md#where-it-lives` for background.
