---
source: shared/contracts/authorization-keys.kernel.yaml
source_sha256: 4c67afd53b53749da037fcf1a2a46396fdcfaf9ff0f5386fd68d1bdb172922b7
context_sha256: 6d9bcc351c3b7539265459c2dcdba4e23378e77f15be4f655c3243bcc0c68893
generated_at: 2026-12-19T10:48:39.390442+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/contracts/authorization-keys.kernel.yaml

## Purpose
Declares the authorization keys owned by the `core` module for the `Translation` subject. It defines two permission rules (read and update) and two named sets that bundle them for role assignment. Translation is kept as its own subject so that permission to reword content is separate from permission to change the underlying entity.

## Key elements
- **`rules`**
  - `read:Translation` (module `core`, scope `tenant`): read an entity's translated fields in the admin shape, with every locale at once.
  - `update:Translation` (module `core`, scope `tenant`): write an entity's translated fields. It never grants a write on the entity itself. That needs a separate key such as `update:Product`.
- **`sets`**
  - `TranslationDisplay`: contains `read:Translation`.
  - `TranslationManagement`: contains `update:Translation`.

## Relationships
- `shared/contracts/authorization-keys.root.yaml` is a sibling contract file in the same directory. The kernel file's `rules` and `sets` use the same shape, so it is presumably one of the sources for the generated output.
- `shared/authorization-keys.generated.yaml` is a related generated artifact. Edit this contract file, not the generated one.
- `scripts/audit/spec-gaps/SKILL.md` is linked in the dependency graph. The file content doesn't show how it uses these keys.

## Notes
- `Translation` is deliberately separate from `Locale` (a translator writes words for a locale that is already active, never the locale's own row) and from the translated entity (so a mistranslation can never change a value). It is unconditional, so `any` is its only reading and no narrower one is spelled out.
- The keys belong to `core`, not `locales`. The subject guards the port in `src/kernel/translation.ts`, which every module with translatable content uses whether or not `locales` is installed. Removing `locales` therefore must not remove the ability to gate rewording on this key.
- On the product write route, `update:Translation` and `update:Product` are stacked so that one alone cannot turn a rewording into a repricing.
