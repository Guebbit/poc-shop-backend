---
source: src/modules/zammad/module.ts
source_sha256: 0a208ea461a45f1f865894d7b004f18fed3df24e01dda23459abb8fd1bbc0c03
context_sha256: 4ce7dd859b9c1a8ce74673d22caacf435ac123518a472862f7312d63cf9041c3
generated_at: 2026-12-14T15:08:21.498211+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/module.ts

## Purpose
Manifest entry for the optional Zammad help-desk module behind the contact form. While `NODE_ZAMMAD_URL` is unset the module is inert and basic mode (support mailbox plus the contact to-do) applies. When set, contact messages are accepted in place of the to-do, handed to Zammad as tickets by a sweep, and fall back to basic mode if Zammad will not take one. The module owns delivery only; replies, status and customer history live in Zammad.

## Key elements
- **Default export** (`satisfies AppModule`), named `'zammad'`, with these fields:
  - `config`: `[zammadConfig.slice]`, the module's config slice.
  - `jobs`: `zammadJobs`.
  - `personalData`: one `'zammad'` section. `collect` calls `zammadService.collectPersonalData`. `erase` calls `zammadService.erasePersonalData` and runs only inside the hard-delete transaction, never at the reversible lock.
  - `subscribe`: registers `zammadService.onProfileChanged` for the `USER_PROFILE_CHANGED` domain event.
  - `onRegistered`: calls `registerContactDelivery({ accept: zammadService.acceptContact, mailboxIsHelpdesk: zammadEnabled })`.
- **Side-effect imports**: `./metrics` registers two gauges with the metrics registry at load, and `./audit` is imported for its side effects.

## Relationships
- `@kernel/registry`: supplies the `AppModule` type that the manifest satisfies.
- `@kernel/events`: `onDomainEvent` is used to subscribe to profile changes.
- `@modules/users`: supplies the `USER_PROFILE_CHANGED` event.
- `@modules/tasks`: supplies `registerContactDelivery`, the port this module installs to take over contact delivery (see `contact-delivery.ts`).
- `./services`: `zammadService` provides the contact, profile-change and personal-data handlers.
- `./config`: supplies `zammadConfig` and the `zammadEnabled` predicate.
- `./jobs`: supplies `zammadJobs`.
- `./metrics` and `./audit`: loaded for their side effects.

## Notes
- The port is installed in `onRegistered`, not at import time. Only a module passed to `registerModules` runs it, so importing this file does not take over the contact form.
- The port itself answers "basic mode" while the URL is unset.
