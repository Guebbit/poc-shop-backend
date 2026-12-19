---
source: src/modules/browser/module.ts
source_sha256: 5e122a0973242383b847dc6d8e5850141af5c38bafc749d32a03fca63996b0ff
context_sha256: 17343ed0d85e4191d401e9c3dbbeb1b0444cbe080e9e112fdb088739e1f31a22
generated_at: 2026-12-19T11:22:30.303548+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/browser/module.ts

## Purpose
Manifest entry for the `browser` module: the headless Chromium the app launches to print HTML as a PDF. The module has no routes and no persistence. Its config slice gates boot, and its `settle` step runs at shutdown.

## Key elements
- **Default export** is an object that `satisfies AppModule`. It is the module's registration entry.
  - `name: 'browser'` is the module identifier.
  - `config: [browserConfig.slice]` is the config slice the module needs to boot. The file's doc comment describes it as the binary path.
  - `settle: settleRenders` is the shutdown hook. It waits for in-flight renders to finish. Without it, a process that exits mid-render would orphan its Chromium and leave its profile on disk.
  - `personalData: 'none'` declares that the module has no collection. A render is transient and holds no stored data.

## Relationships
- `src/kernel/registry.ts`: supplies the `AppModule` type, which the manifest is checked against.
- `src/modules/browser/config.ts`: supplies `browserConfig`, whose `slice` is registered in `config`.
- `src/modules/browser/services/pdf.ts`: supplies `settleRenders`, which is wired in as `settle`.
- `src/modules/browser/tests/unit/shutdown.test.ts`: a neighbor in the graph. It most likely covers the shutdown behavior, but the file content doesn't show this.
- `src/modules/cart/module.ts`: a neighbor in the graph. Nothing in this file references it.

## Notes
- The file contains only declarations and no logic. The behavior lives in `src/modules/browser/config.ts` and `src/modules/browser/services/pdf.ts`.
- The shutdown rationale is documented in `docs/modules/browser.md#shutdown`.
