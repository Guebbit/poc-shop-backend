---
source: tests/unit/scripts/scaffold/options.test.ts
source_sha256: a77e935e03129333e9a8f531c393bd7df04cb688773873da7093d71966b7b05d
context_sha256: 88d3a30d249638f5f9db3cf4f61a1f6d944f7f43657fa8544929a4f883d7d78a
generated_at: 2026-12-14T16:50:04.593254+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/scaffold/options.test.ts

## Purpose
Unit tests for the scaffold script's command-line parsing. They cover the defaults, every flag, and each refusal case, so the CLI shell that calls the parser can stay untested.

## Key elements
- **`describe('parseArguments')`** is the only suite. It has three kinds of test:
  - **Defaults:** `['field-notes']` parses to `tier: 'core'`, `audit: true`, `regenerate: true` and the placeholder summary `TODO: one sentence on what field-notes is for.`. No `entity` key is set.
  - **All flags:** `--tier`, `--entity`, `--summary`, `--no-audit` and `--no-regenerate` are all read. `--tier shop` comes before the positional `boxes`, which checks that a flag's value isn't taken for the module name.
  - **Refusals (`it.each`):** each bad input must make `isRefusal(result)` true and produce an `error` matching a pattern:

    | Input | Error pattern |
    |---|---|
    | no arguments | `name is required` |
    | `['a', 'b']` | `Unexpected argument "b"` |
    | `Bad_Name` | `not a usable module name` |
    | `--entity lower` | `not a PascalCase` |
    | `--tier other` | `"core" or "shop"` |

## Relationships
- Imports `parseArguments` and `isRefusal` from `scripts/scaffold/options.ts` and tests only those two. `parseArguments` returns either the parsed options or a refusal object with an `error` string, and `isRefusal` tells the two apart.

## Notes
- Error checks use regex matches, not exact strings, so the wording can change as long as the key phrases stay.
- The refusal test checks `isRefusal(result) && result.error`, so a non-refusal result would fail the `toMatch` assertion.
