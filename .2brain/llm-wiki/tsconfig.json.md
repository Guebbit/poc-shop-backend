---
source: tsconfig.json
source_sha256: 11def9a558baa0a341421ee10741089f84c38d4eb100ff06dabbb6e52c21183d
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T16:53:49.038661+00:00
model: claude-code:claude-sonnet-5-5
---

# tsconfig.json

## Purpose
TypeScript compiler configuration for the project. It sets strict type checking and defines path aliases and the set of files included in the project. Because `noEmit` is true, it is used for type checking and editor tooling only, not for producing build output.

## Key elements
- **Language/module settings**: `target` is `ES6`, `lib` is `ES2023`, `module` is `es2020`, and `moduleResolution` is `bundler`.
- **Strictness**: `strict: true`, `forceConsistentCasingInFileNames`, and `verbatimModuleSyntax`. `noPropertyAccessFromIndexSignature` is explicitly `false`.
- **Interop**: `esModuleInterop`, `resolveJsonModule`, and `skipLibCheck` are enabled.
- **Output flags**: `noEmit: true`, `composite: true`, `sourceMap: true`, and `outDir: ./dist`.
- **`paths` aliases**:
  - `@types` → `./src/types`
  - `@api/*` → `./api.generated/*`
  - `@tests/*` → `./tests/support/*`
  - `@app/*` → `./src/app/*`
  - `@infrastructure/*` → `./src/infrastructure/*`
  - `@kernel/*` → `./src/kernel/*`
  - `@modules/*` → `./src/modules/*`
  - `@scenarios/*` → `./scenarios/*`
  - `@domain-primitives/*` → `./src/domain-primitives/*`
- **Types**: `types` is `["node", "jest"]`. `typeRoots` is `./src/types` and `./node_modules/@types`.
- **`include`**: generated API code, `src` (`.ts` and `.json`), `tests`, `scenarios` (`.ts` and `.json`), `scripts`, `k8s`, `shared/contracts/*.ts`, `shared/locales/*.json`, and `package.json`.
- **`exclude`**: `node_modules`.

## Relationships
The dependency graph lists no neighbors, so no interactions with other files are recorded. The file is read by the TypeScript compiler and editors.

## Notes
- `paths` only affects type resolution. With `noEmit`, runtime resolution of these aliases (bundler, Jest, etc.) must be configured separately. This file does not do that.
- `module: es2020` combined with `moduleResolution: bundler` implies the code is bundled rather than run directly by Node.
- `verbatimModuleSyntax` requires type-only imports to use `import type`.
- `@types` has no `/*` wildcard, so it maps only to the `./src/types` entry point.
- `src/types` is also a `typeRoot`, so it serves both as an alias target and as a source of global type packages.
- `package.json` is in `include` so it can be imported as JSON (`resolveJsonModule`).
