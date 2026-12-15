---
source: src/modules/account/cases/code-normalization.cases.yaml
source_sha256: 144098a08a0b057c88625646e4a72c8be78769d6031aa9511b5b4351b3371394
context_sha256: 699b758acf02892b61a2d0b5439c2482329026876552e52701e003f22782b2fa
generated_at: 2026-12-14T11:26:46.110567+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/cases/code-normalization.cases.yaml

## Purpose
A table of test cases that pins down how a code typed into a two-factor field is normalized. The rule, stated in the file's header comment, is that the cleaned form keeps only letters and digits, in lower case. Spaces, dashes and capitals are how people read and copy a code. Anything else is removed, and a non-ASCII digit is never folded into an ASCII digit. The comment says "every door agrees" on this one rule, so the cases act as a shared spec.

## Key elements
A single top-level `cases:` list. Each entry has three fields:
- `name`: a description of the scenario.
- `code`: the raw input as typed.
- `cleaned`: the expected normalized output.

The ten cases cover:
- **Whitespace and separators:** an inner space (`'123 456'` → `123456`), dashes (`'123-456'`), and surrounding whitespace including a trailing newline (`"  123456 \n"`).
- **Case folding:** `ABCDEF0123` → `abcdef0123`, and a capitalized backup code with a space (`'A1B2C 3D4E5'` → `a1b2c3d4e5`).
- **Backup-code formats:** a code shown in dash-separated groups (`a1b2-c3d4-e5`), and a code that is already clean and stays unchanged.
- **Empty result:** `' - '` → `''`.
- **Non-ASCII digits:** `'12٣456'` → `'12456'`. The Arabic-Indic digit is dropped, not read as 3.
- **Punctuation:** `'12.34/56'` → `'123456'`.

## Relationships
The graph links this file to `src/modules/account/rules.yaml`. The file's content doesn't show how they interact. Judging by the file's role as a cases table, the likely link is that `rules.yaml` defines or references the normalization rule these cases check. Treat that as an inference.

## Notes
- The "non-ASCII digit is removed" case guards against Unicode digit handling, where a naive "is digit" check would keep or convert such characters.
- An input with nothing usable gives an empty string, not an error or null.
- The cases only record input and expected output. The file has no code, so the normalizer itself lives elsewhere.
