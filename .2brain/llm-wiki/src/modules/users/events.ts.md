---
source: src/modules/users/events.ts
source_sha256: a95f9e0d6604584b6e53f93bf2ab677e8bcd6ef891a49c019ede9e148a26bc41
context_sha256: eb7a2307658a43eb646425a126c56121cf957c70181fc8fa6cbb966d83858893
generated_at: 2026-12-14T14:35:00.665470+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/events.ts

## Purpose
Declares the domain event names the users module emits. Each name is a string constant checked against the kernel's `DomainEventName` type. The events themselves are specified in `./asyncapi.domain-events.yaml`. The file also re-exports the `UserChangedField` type.

## Key elements
- `USER_SETUP_REQUESTED` – `'user.setup_requested'`
- `USER_DEACTIVATED` – `'user.deactivated'`
- `USER_DELETION_CANCELED` – `'user.deletion_canceled'`
- `USER_ERASED` – `'user.erased'`
- `USER_PROFILE_CHANGED` – `'user.profile_changed'`
- `UserChangedField` (type re-export from `@types`) – the personal-data fields whose change is announced. It is the generated enum of `user.profile_changed`. Its names match those in the audit trail (`src/modules/users/services/audit-changes.ts`). Preferences such as locale and consent are not included.

## Relationships
- `src/kernel/events.ts`: supplies the `DomainEventName` type. Every constant uses `satisfies DomainEventName`, so a name the kernel doesn't know fails type-checking.
- `src/types/index.ts`: the source of the re-exported `UserChangedField` type. The file imports it through the `@types` alias.
- The neighbor files `src/modules/users/services/activation.ts`, `src/modules/users/services/create.ts`, `src/modules/users/services/credentials.ts`, `src/modules/users/services/remove.ts` and `src/modules/users/services/update.ts`, along with `src/modules/users/module.ts` and `src/modules/users/index.ts`, are related through the dependency graph. The file content doesn't show how they use these constants.
- `src/modules/users/tests/unit/public-events.test.ts`, `src/modules/users/tests/contract/api.contract.test.ts` and `src/modules/users/tests/integration/service.test.ts` are also graph neighbors, and this file doesn't show how they use it.

## Notes
- The constants use `satisfies`, so each keeps its literal string type instead of widening to `string`.
- The YAML file is the source of truth for the event contracts. Adding or renaming an event here also requires the matching channel in `asyncapi.domain-events.yaml`.
