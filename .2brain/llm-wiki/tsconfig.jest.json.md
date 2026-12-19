---
source: tsconfig.jest.json
source_sha256: 709f364c20f0f2ba7a5a8e092b28c20c00f69975982ec6e84980b374ca839014
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T12:51:55.485897+00:00
model: claude-code:claude-sonnet-5-5
---

# tsconfig.jest.json

## Purpose
A TypeScript config used when running tests under ts-jest. It extends the base `./tsconfig.json` and overrides a few compiler options so the app's source can be imported and transpiled in Jest's CommonJS VM.

## Key elements
- `extends: "./tsconfig.json"`: inherits all base compiler settings.
- `module: "node16"` and `moduleResolution: "node16"`: needed to resolve subpath exports such as `@opentelemetry/semantic-conventions/incubating`. Without them, tests cannot import `src/app.ts`.
- `verbatimModuleSyntax: false`: turns off the base config's requirement that type-only imports be marked. ts-jest transpiles per file and doesn't need that guarantee.

## Relationships
- No graph neighbors are listed for this file.

## Notes
- Don't add `isolatedModules: true`, even though ts-jest warns about it. With it, ts-jest stops downlevelling `await import(...)` to `require`, and dynamic imports in unit tests then fail under Jest's CJS VM.
- The warning is suppressed through the Jest config rather than here, because it would otherwise print a 58-line banner per test file. The unit suite now runs from the pre-commit hook, so this would show on every commit.
