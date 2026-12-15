---
source: scripts/eslint/controller-chain-must-catch.ts
source_sha256: c9d8a6eab196d1d21338130c16cd1bc6a725344a28fd015962c1990a0eae2c90
context_sha256: 374891e5a2c6da5ee314aaa3ff97c193e60744f1ead2f21afd248453d42cfd60
generated_at: 2026-12-14T10:24:43.693689+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/eslint/controller-chain-must-catch.ts

## Purpose

Defines a custom ESLint rule, `controllerChainMustCatch`, that requires a promise chain (one using `.then`) started in a controller's exported handler to end in `.catch()`. The global handler in `app.ts` is only a safety net. It can answer a wrong status, for example 500 for a malformed id that should be a bad request. It also cannot clean up after a failure, such as an orphaned upload, or record a domain metric.

## Key elements

- `controllerChainMustCatch`: the exported rule, built with `ESLintUtils.RuleCreator.withoutDocs`. It has type `problem`, takes no options, and reports a single message id, `missing`. It visits every `CallExpression`.
- `chainMethods(call)`: walks a call chain from the outermost call inward and returns the method names.
- `insidePromiseHandler(node, parentOf)`: returns true when the chain sits inside a function passed to `.then`, `.catch` or `.finally`. Such a chain rejects into the owning chain, so it is not reported.
- `insideExportedFunction(node, parentOf)`: finds the outermost enclosing function and returns true only if it is directly exported (named or default). It also handles `export const fn = ...` by looking past the `VariableDeclarator`.
- `isPromiseCallbackFunction`, `isEnclosingFunction`, `grandparentOf`: small type-guard and navigation helpers.
- `ParentOf`: a type for parent lookup. The lookup is built per visited call from `context.sourceCode.getAncestors()`, because TSESTree does not type a bare `.parent` link.
- `HANDLER_METHODS`: the set `then`, `catch`, `finally`.

## Relationships

- `scripts/eslint/index.ts` is the neighboring module in the same directory. It presumably registers or exports this rule, but the file shown does not confirm that.
- `tests/unit/scripts/eslint/controller-chain-must-catch.test.ts` is the unit test for this rule.

## Notes

- A call is reported only if all of the following hold:
  - It is the outermost call of its chain. If the parent is a `MemberExpression` whose object is the call, the call is skipped.
  - The chain includes `then` and does not include `catch`.
  - It is not inside a promise handler callback.
  - It is inside an exported function.
- A private helper that returns its chain is deliberately not flagged. It delegates to its caller. The file's example is a reset-request handler whose caller's `.catch` intentionally swallows errors so the response is the same for known and unknown emails.
- Chains inside `.then`, `.catch` or `.finally` callbacks are exempt. Reporting them would push people to silence the rule.
- A chain using only `.finally` or `.catch` is not examined, because the rule requires `then` to be present.
- Despite the name "controller", the rule does not check file paths. It flags any exported function in any file where the rule is enabled, so scoping to controller files must come from the ESLint configuration.
