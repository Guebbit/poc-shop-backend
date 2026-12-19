---
source: src/modules/zammad/module.ts
source_sha256: 0a208ea461a45f1f865894d7b004f18fed3df24e01dda23459abb8fd1bbc0c03
context_sha256: e0753358f77f12191f3941bc0bc620a1b8e0d955e785850a78a1f41eb1be7d6f
generated_at: 2026-12-19T12:28:51.983954+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/module.ts

## Purpose
Manifest entry for the optional Zammad help-desk module behind the contact form. While `NODE_ZAMMAD_URL` is unset the module is inert and basic mode (support mailbox plus the contact to-do) applies. When the URL is set, contact messages go to Zammad as tickets instead of the to-do, handed over by a sweep. Zammad is the fallback to basic mode when it will not accept a ticket. The module owns delivery only. Replies, status and customer history stay in Zammad.

## Key elements
- **Default export** is an object that `satisfies AppModule`, with `name: 'zammad'`.
  - `config`: `[zammadConfig.slice]`, which contributes the module's config slice.
  - `jobs`: `zammadJobs`.
  - `personalData`: one `'zammad'` section. `collect` calls `zammadService.collectPersonalData(subject)`. `erase` calls `zammadService.erasePersonalData(subject, session)`. Erasure runs only inside the hard-delete transaction, never at the reversible lock.
  - `subscribe`: registers `zammadService.onProfileChanged` as a listener for `USER_PROFILE_CHANGED` through `onDomainEvent`.
  - `onRegistered`: calls `registerContactDelivery` with `accept: zammadService.acceptContact` and `mailboxIsHelpdesk: zammadEnabled`.
- **Side-effect imports**: `./metrics` registers two gauges with the metrics registry at module load. `./audit` is also imported only for its side effects.

## Relationships
- `@kernel/registry` supplies the `AppModule` type that the manifest must satisfy.
- `@kernel/events` supplies `onDomainEvent`, used to subscribe to profile changes.
- `@modules/users` supplies the `USER_PROFILE_CHANGED` event.
- `@modules/tasks` (`src/modules/tasks/index.ts`) supplies `registerContactDelivery`. The port is defined in `src/modules/tasks/contact-delivery.ts`, and the tasks module otherwise handles the contact to-do.
- `./config` provides `zammadConfig` and `zammadEnabled`. `./jobs` provides `zammadJobs`. `./services` provides `zammadService`. `./metrics` and `./audit` are loaded for their side effects.
- `module.yaml` sits alongside this file. Its contents are not visible here.

## Notes
- The contact-delivery port is installed in `onRegistered`, not at import time. Only a module that `registerModules` is given runs this hook, so merely importing the file does not take over the contact form.
- The port itself answers "basic mode" while the URL is unset.
