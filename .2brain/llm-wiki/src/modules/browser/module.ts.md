---
source: src/modules/browser/module.ts
source_sha256: 5e122a0973242383b847dc6d8e5850141af5c38bafc749d32a03fca63996b0ff
context_sha256: 94f2bc0ea74c38065caf7653cadd1152a1c16f09b880ac52f68a1fe954b2edab
generated_at: 2026-12-14T12:16:16.237225+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/browser/module.ts

## Purpose
Manifest entry for the `browser` module, the headless Chromium the app launches to print HTML as a PDF. The module has no routes and no persistence. Its config slice acts as the boot gate, and its `settle` step runs at shutdown.

## Key elements
- **Default export** is an object declared `satisfies AppModule` with these fields:
  - `name: 'browser'`.
  - `config: [browserConfig.slice]` is the module's config slice. The file's doc comment calls it the boot gate and describes it as the binary path.
  - `settle: settleRenders` is the shutdown step. It waits for in-flight renders to finish. Without it, a process that exits mid-render would orphan its Chromium and leave its profile on disk.
  - `personalData: 'none'` declares that the module has no collection. A render is transient and holds no stored data of its own.

## Relationships
- `src/kernel/registry.ts` provides the `AppModule` type. This file imports it as a type only and uses it to check the manifest shape.
- `src/modules/browser/config.ts` provides `browserConfig`. Its `.slice` is registered in `config`.
- `src/modules/browser/services/pdf.ts` provides `settleRenders`, which is wired in as `settle`.
- `src/modules/browser/module.yaml` and `src/modules/browser/tests/unit/shutdown.test.ts` are graph neighbors. This file's content doesn't show how it interacts with either. The test's name suggests it covers shutdown behavior.

## Notes
- The file has no logic of its own. All behavior lives in `config.ts` and `src/modules/browser/services/pdf.ts`.
- The doc comment points to `docs/modules/browser.md#shutdown` for the shutdown details.
