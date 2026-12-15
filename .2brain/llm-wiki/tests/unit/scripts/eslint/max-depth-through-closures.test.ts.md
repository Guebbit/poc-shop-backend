---
source: tests/unit/scripts/eslint/max-depth-through-closures.test.ts
source_sha256: 03554c4ad227dbf4380612b0da4a4053085197ff472e42ba785458a4041fa8f9
context_sha256: 432e0ccfb01b4621c7e32c72473a58e6ebba185f365b9b2026ca83b4569227bb
generated_at: 2026-12-14T16:44:40.964309+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/eslint/max-depth-through-closures.test.ts

## Purpose
Unit tests for the custom ESLint rule `maxDepthThroughClosures`. They pin down what counts as a nesting level, how the depth count carries through callbacks, and what resets it. The snippets are JavaScript ports of the PHP twin's `Nesting` fixtures (Reds, Greens, FileLevel, ProductionLimits), so both backends give the same answer for the same code shape.

## Key elements
- `tester`: an ESLint `RuleTester` configured with `ecmaVersion: 'latest'` and `sourceType: 'module'`.
- `PROD`: the options `[{ max: 3 }]`, the production limit.
- `SPEC`: the options `[{ max: 4 }]`, the limit for test files.
- `tester.run('max-depth-through-closures', maxDepthThroughClosures as never, { valid, invalid })`: the single test suite. The rule is cast to `never` to satisfy the RuleTester typing.
- Valid cases cover:
  - A shallow block inside a callback inside a loop.
  - Class methods and object-literal methods, which restart the count at zero.
  - An `else if` chain, which opens no extra level.
  - A file-level callback such as a spec's `it(...)`, which starts at zero.
  - Four blocks under `SPEC`.
  - Loop headers, `switch` discriminants and `else if` conditions, which sit on the outer level. A callback inside them keeps the outer count.
  - No options given, where the default is three.
- Invalid cases expect the `tooDeep` message ID, often with the line and `data: { level, max }`. They cover:
  - A fourth block under `PROD`, reported once.
  - The count carrying through callbacks, including `forEach`, arrow-to-function-expression chains and nested closures.
  - A callback inside a condition.
  - A `switch` discriminant and an `else if` condition, where the reported line shows that the head construct is not counted.
  - `catch` and `finally`, each one level deeper than the `try` that owns them.
  - A mixed `while`/`switch`/`try` case, where each construct opens a level and a case body is one deeper.

## Relationships
- Imports `maxDepthThroughClosures` from `scripts/eslint/max-depth-through-closures.ts` and tests it only through `RuleTester`.
- The PHP `Nesting` fixtures are the reference for the expected behaviour. They are mirrored here, not imported.

## Notes
- Some invalid cases assert both the reported line and the level. This distinguishes the intended counting from the wrong one, which would report an earlier line (for example line 5 instead of line 6 in the `switch` case).
- The comment on the first invalid case says the plain `max-depth` rule would restart the count at a callback. This rule carries the count through instead.
