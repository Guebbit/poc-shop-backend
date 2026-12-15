---
source: src/modules/invoicing/tests/unit/config.test.ts
source_sha256: d86abbf1d00fb7aa0b8f99467e50b33f15cc2eabb79c5d6a213d8eacc69f317f
context_sha256: 965529c7ee07073e998d655cfcc5960c62617d733335ca8b40bfd524c98f2780
generated_at: 2026-12-14T12:50:33.674727+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/tests/unit/config.test.ts

## Purpose
Unit test for the invoicing module's boot-time configuration check. It verifies that the app refuses to start unless the operator's legal identity is set. This identity is optional in `site`, and every invoice prints it as the seller. The check only reads environment variables, so a unit test is enough.

## Key elements
- `OPERATOR`: a constant with the five required variables (`NODE_LEGAL_NAME`, `NODE_LEGAL_STREET`, `NODE_LEGAL_CITY`, `NODE_LEGAL_ZIP`, `NODE_LEGAL_COUNTRY`), each set to a valid value.
- `OPERATOR_VARIABLES`: the keys of `OPERATOR`, cast to a typed key array. This array drives the parameterised test.
- `withoutEnvironmentInThisFile([...])`: called at module level for `NODE_ENV` and all operator variables. It isolates those variables for this file.
- `configure()`: sets `NODE_ENV` to `development` and applies the full `OPERATOR` set. This gives each case a passing deployment to break.
- Test `refuses to boot with no %s` (`it.each` over the five variables): unsets one variable and expects `assertModuleConfig` to throw a message matching `<name> is required with the invoicing module`.
- Test `boots with all five set`: expects no throw when everything is set.

## Relationships
- `@kernel/module-config`: provides `assertModuleConfig`, which the tests call as `assertModuleConfig([invoicingModule], [])`.
- `src/modules/invoicing/module.ts`: the default export, `invoicingModule`, is the module passed to the check. The test goes through `assertModuleConfig` instead of reading the manifest directly. The file's header says the wiring is half of what makes the check run.
- `tests/support/environment.ts` (imported as `@tests/environment`): supplies `withoutEnvironmentInThisFile` and `setEnvironment` for isolating and setting environment variables.

## Notes
- Every case sets `NODE_ENV` away from `test`. The gate short-circuits under the test environment, so leaving it alone would make the assertions meaningless.
- Setting a variable to `undefined` through `setEnvironment` is how a variable is "removed".
