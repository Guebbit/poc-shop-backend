---
source: tests/unit/infrastructure/persistence/normalize-email.test.ts
source_sha256: da348226d42ede4e7adafa9c21c3387b12d5328eded98b68c78a0cf788d35daa
context_sha256: 696fe32659dc4b16babd079a3cd185a2b0bb749034309f3abecf527c65a8e4bd
generated_at: 2026-12-14T16:28:56.754386+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/persistence/normalize-email.test.ts

## Purpose
Unit tests for the two email-normalization helpers in `@infrastructure/persistence/normalize-email`. They pin down the difference between a plain normalized address (`normalizeEmail`) and a canonical mailbox identity (`canonicalMailbox`) that folds equivalent addresses into one.

## Key elements
- **`describe('normalizeEmail')`**: checks that surrounding whitespace is trimmed and the address lowercased (`'  Ada@Example.com  '` → `'ada@example.com'`), and that an already-normalized address is returned unchanged (idempotent).
- **`describe('canonicalMailbox')`**:
  - Table-driven (`it.each`) folding: case differences, `+tag` suffixes (including multiple `+` segments), and surrounding whitespace all collapse to the same lowercase base address.
  - Gmail-only rules: dots in the local part are dropped and `googlemail.com` becomes `gmail.com`. Other domains keep their dots (`a.da@example.com` stays as is).
  - Distinct mailboxes stay distinct, whether the local part or the domain differs.
  - Malformed input is left alone apart from lowercasing: a leading `+` (`+tag@example.com`) is not stripped, and an address with no `@` (`NoAtSign`) is only lowercased, as validation is expected to handle it.
  - A `+` in the domain is never stripped (`ada@exa+mple.com` is unchanged).

## Relationships
- Imports `canonicalMailbox` and `normalizeEmail` from `src/infrastructure/persistence/normalize-email.ts` (via the `@infrastructure` alias) and tests only that module's behavior. It has no other dependencies.

## Notes
- The tests document that dot-folding and domain unification are Gmail-specific, because other providers treat dots as significant.
- Tag stripping applies only to the local part.
- Malformed addresses are deliberately not rejected here. The tests expect them to pass through lowercased.
