---
source: tests/cross-cutting/locale-namespaces.test.ts
source_sha256: 6e2b767cbdd381f2cc5704d62046b06cc9f8de3fb735777fdbe6e8ccd8565b34
context_sha256: d77041d204eb8b97ac1dd8cedd06475c56150f39d49f1f3541168f88612e0ec0
generated_at: 2026-12-14T15:25:47.794689+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/locale-namespaces.test.ts

## Purpose
Guards locale ownership across modules. Each module ships its own dictionaries in `src/modules/<name>/locales/`, and `infrastructure` deep-merges them over the shared file at boot with last-writer-wins semantics. That merge fails silently, producing wrong copy instead of an error. This test catches two cases: a module shadowing a shared key, and two modules colliding on the same key. Language parity across locales is checked separately by a different test against the merged dictionaries.

## Key elements
- `SHARED_LOCALES`: path to `shared/locales` under `REPO_ROOT`.
- `flatten(value, prefix)`: returns every dotted leaf key of a nested dictionary, e.g. `account.email.reset-request.subject`.
- `readDictionary(file)`: reads and parses a JSON dictionary.
- `moduleKeys()`: scans `MODULES_ROOT`. For each module with an English dictionary under its `locales` folder, it maps module name to that file's flattened keys. Modules are discovered from disk, not listed.
- `CO_OWNED_NAMESPACES`: prefixes that several modules may write into: `tasks.task-kind.`, `tasks.task-category.` and `validation.attributes.`. The prefix is shared, but each key still has exactly one owner.
- Test suite `locale namespaces across modules`:
  - **Canary**: modules exist and at least one ships a dictionary. It does not pin a module count.
  - **No shadowing**: no module key may exist in the shared English dictionary. The `generic.error-*` keys are a contract the paired frontend reads via `GET /locales/:locale`.
  - **No duplicate claims**: no key is defined by two modules.
  - **Namespace ownership**: every module key must start with `<module>.`, unless it falls under a co-owned prefix.

## Relationships
- Imports `MODULES_ROOT` and `REPO_ROOT` from `tests/support/paths.ts` (aliased `@tests/paths`) to locate the module folders and the shared locales folder.
- Reads the real module and shared locale files on disk; it does not call application code.

## Notes
- Only the English dictionary is inspected. Other languages are left to the parity test.
- Failures list the offending keys and module names, since each assertion compares an array of clash strings against `[]`.
- Adding a key to a co-owned namespace passes the stray check, but the duplicate-claims test still requires that no other module defines the same key.
