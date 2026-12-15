---
source: src/modules/account/two-factor/typed-code.ts
source_sha256: dbadccb862e3e6b1c4ecc36dd01e32210bd4dc4b4041cc2262bdd76685daf874
context_sha256: e44de1bf8644d10a04759cecfaa021eb06fcbd4ebb3854e9fd411480cf212bb8
generated_at: 2026-12-14T12:02:36.372675+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/two-factor/typed-code.ts

## Purpose
Defines the single normalization rule for a code a person types into a code field. Every entry point that accepts a typed code is meant to clean it the same way, so this file holds that rule in one place.

## Key elements
- `cleanTypedCode(code: string): string` is the only export. It removes every character outside `0-9a-z`, matched case-insensitively, then lower-cases the result.
  - Spaces, dashes and capitals count as copy/read formatting, not part of the code.
  - Non-ASCII digits are removed, not converted to ASCII digits.
  - It returns an empty string when nothing usable was typed.

## Relationships
- `src/modules/account/two-factor/index.ts` sits in the same folder and is the module's index file.
- `reauth.ts`, `two-factor-enrollment.ts` and `two-factor-lockout.ts` (all in `src/modules/account/services/`) are listed as graph neighbors. The file's doc comment says every entry point shares this one rule, which fits services that take typed codes, but the file itself doesn't show how they call it.
- `src/modules/account/tests/unit/code-normalization-conformance.test.ts` is the conformance test for this rule.

## Notes
- The function normalizes only. It does no length or format validation, and an empty result is a valid return value.
- The doc comment says the rule is shared with a case file, `src/modules/account/cases/code-normalization.cases.yaml`. To change the rule, update that case file (see `docs/understand/shared-rules.md`, section "adding a case") along with the code.
