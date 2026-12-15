---
source: tests/cross-cutting/guarded-steps-stay-unpublished.test.ts
source_sha256: 4325f1bfe009311b909cc80d2abbf12a0011a70740cad04b262c6976c477f5f5
context_sha256: 61d2c09f51fb79212d29bbce5b123b25044cfa8653c9773c75df03b35dc42a64
generated_at: 2026-12-14T15:25:05.570472+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/guarded-steps-stay-unpublished.test.ts

## Purpose
A cross-cutting test that enforces one architectural rule: any function tagged TSDoc `@internal` (a "step" that runs behind a guarded "door", such as `settlePayment` behind `confirmPayment`) must never be reachable from its module's barrel (`src/modules/<name>/index.ts`). It uses the TypeScript compiler API to follow `export *` chains, renamed re-exports and object literals that bundle functions. The tag is applied by a person. Finding untagged steps is left to `scripts/audit/reachability/SKILL.md`.

## Key elements
- `ROOT`, `MODULES`, `barrels`: the repo root, the `src/modules` folder, and every module's `index.ts` that exists.
- `compilerOptions`: read from the repo's `tsconfig.json` with `noEmit` set, so path aliases like `@modules/*` resolve.
- `isTaggedInternal(declaration)`: true if the declaration's JSDoc tags include `internal`.
- `guardOver(program)`: builds the guard for a given program and returns `{ checker, target, leaksOf }`. It is a function of the program so the same rules run on the real barrels and on the test fixture.
  - `target`: follows aliases (imports and re-exports) to the final symbol.
  - `referencedSymbol`: resolves what a bundled value points at. It handles an identifier, a property access, and an arrow or function expression that only forwards to a call, with an expression body or a single braced `return`. A wrapper that does anything else is treated as a door and not followed.
  - `spreadSymbols`: resolves `...spread`, using the exports of a namespace import or the properties of an object's type.
  - `bundledSymbols`: collects the symbols an object-literal `const` bundles by reference.
  - `leaksOf(barrel, module)`: returns `module: name` lines for exported `@internal` symbols, and `module: export.key` lines for `@internal` symbols bundled inside an exported object. It throws if the barrel has no module symbol.
- `program` / `{ checker, leaksOf }`: the guard over the real barrels.
- `KNOWN_STEPS`: five named steps (`account`, `inventory`, `payments`), filtered to modules where `isDeployed(module)` is true.
- `taggedSteps()`: lists every `@internal` top-level variable or function declaration under `src/modules`.
- `FIXTURE` / `fixtureGuard`: an in-memory two-file barrel, served through a patched compiler host. It has one export for each way a step can be carried out, plus a wrapper that is a door and must not be flagged.
- Tests:
  - Canary: the tag is read, so `taggedSteps()` contains `KNOWN_STEPS`.
  - Canary: a known door resolves, so the payments barrel exports `paymentService`. It is skipped if payments isn't deployed.
  - Canary: the fixture yields exactly the expected five leaks.
  - The real check: `leaksOf` over all barrels returns `[]`.

## Relationships
- `@tests/paths` (`tests/support/paths.ts`): supplies `isDeployed`, which drops `KNOWN_STEPS` entries and skips the payments canary for modules missing from a stripped checkout.
- `scripts/scaffold/templates-code.ts` and `tests/unit/infrastructure/runtime/span-scrub.test.ts` are graph neighbors. This file does not import either of them, and nothing in its content shows a direct interaction.

## Notes
- The canaries guard against the check passing vacuously, for example if the tag stopped being read or the barrels stopped resolving.
- Only top-level `const` and `function` declarations are scanned for `@internal` in `taggedSteps()`.
- The fixture's `aGuardedDoor` wrapper does more than forward, so it is deliberately not reported.
- The expected fixture output is compared after `toSorted()`.
