---
source: src/modules/account-tasks/module.ts
source_sha256: bdb8f65db800223ce544085b68592d54e9914fdcde1cd279e3b284689ad15290
context_sha256: 3b0d564ec65e9d186478e2fa2b6b70904155277d815ddbd9a431ecaa2b5a1e51
generated_at: 2026-12-19T11:11:21.783800+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account-tasks/module.ts

## Purpose
Manifest entry for the `account-tasks` module, which manages an account's to-dos in response to data-export events. When an export fails, a to-do is opened for the staff who erase accounts. When a later export is ready, that to-do is closed. The module has no collection and no route. The `tasks` module does the actual writing.

## Key elements
- **Default export** is an object that `satisfies AppModule` with these fields:
  - `name: 'account-tasks'`.
  - `personalData: 'none'`. The module writes through `tasks`, which exports and erases its own rows.
  - `subscribe()` registers two domain-event listeners with `onDomainEvent`:
    - `ACCOUNT_EXPORT_FAILED` is handled by `accountTasksService.onExportFailed`.
    - `ACCOUNT_EXPORT_READY` is handled by `accountTasksService.onExportReady`.

## Relationships
- `@kernel/registry`: supplies the `AppModule` type that the manifest must satisfy.
- `@kernel/events`: supplies `onDomainEvent`, which is used to subscribe.
- `@modules/account`: supplies the `ACCOUNT_EXPORT_FAILED` and `ACCOUNT_EXPORT_READY` event constants. These are the events the module reacts to.
- `./services`: supplies `accountTasksService`, which holds the handlers.

## Notes
- No producer imports this module. If it is deleted, a failed export simply has no listener.
- The module is purely event-driven, so all behavior lives in the service handlers and not in this file.
- The doc comment points to `docs/modules/account-tasks.md#its-neighbourhood` for more detail.
