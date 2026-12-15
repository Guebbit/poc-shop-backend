---
source: tsconfig.jest.json
source_sha256: 709f364c20f0f2ba7a5a8e092b28c20c00f69975982ec6e84980b374ca839014
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T16:53:36.789720+00:00
model: claude-code:claude-sonnet-5-5
---

# tsconfig.jest.json

## Purpose
A TypeScript config used when running tests under jest (via ts-jest). It extends the main base config and overrides only the module settings needed so that tests can import the app code and run under jest's CommonJS VM.

## Key elements
- `extends: "./tsconfig.json"`: inherits all base compiler options.
- `module: "node16"` and `moduleResolution: "node16"`: required because the app imports subpath exports (`@opentelemetry/semantic-conventions/incubating`), which only `node16` resolution understands. Without this, the app entry point cannot be imported by a test.
- `verbatimModuleSyntax: false`: turns off the bundler-style requirement that type-only imports be marked. ts-jest transpiles per file and does not need that guarantee.

## Relationships
No graph neighbors; this file has no tracked dependency-graph connections. Per its comments, it is meant for the jest/ts-jest setup, where a ts-jest warning is suppressed through jest's own configuration.

## Notes
- Do not add `isolatedModules: true`, even though ts-jest warns that a hybrid module kind wants it. With that flag ts-jest stops downlevelling `await import(...)` to `require`, and the dynamic import in a unit test then fails under jest's CJS VM.
- The warning is deliberately suppressed in the jest configuration. Without that, each test file prints a banner (58 lines in total), which is noisy now that the unit suite runs from the pre-commit hook.
- The file contains `//` comments, so it is JSONC, not strict JSON.
