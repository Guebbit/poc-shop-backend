---
source: src/modules/tasks/contact-delivery.ts
source_sha256: 090d86eba71a77e13a41eb468107d201d0bcd2ce26a93f36066efda7f3bab85e
context_sha256: 7df3be9cb4a321d610210565eab4ae5bd727a0e67fca1a86de3a5b22e8a52eed
generated_at: 2026-12-14T14:21:36.348636+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/contact-delivery.ts

## Purpose
Defines the contact-delivery port: a hook that lets another module take over a contact-form message instead of it becoming a to-do, when the support mailbox is a help desk. Basic mode (no port installed, or a port that declines) is the default and remains the safety net: a to-do plus a mail to `NODE_SUPPORT_EMAIL`. The port is installed by the answering module from its own `onRegistered`, so `tasks` never names that module.

## Key elements
- `ContactMessage` — the normalised, screened form payload: optional `name`, `email`, `subject`, `message`, optional `category`, `reference`, `subjectId` (signed-in sender), `suspectedSpam` (email check refused the address; help desk files it closed and tagged spam, notifying nobody), and `receivedAt`.
- `ContactDelivery` — the interface a module supplies:
  - `accept(message)` — resolves `true` once the message is durably stored (so no to-do is filed), or `false` if the port is not on. It only stores and returns; it must not call the help desk within the request.
  - `mailboxIsHelpdesk()` — whether the support mailbox is currently a help desk.
- `registerContactDelivery(port?)` — installs the port, or removes it when called with no argument.
- `contactDelivery()` — returns the installed port or `undefined`. Marked `@internal`, for `tasks` services only.
- `supportMailboxIsHelpdesk()` — `true` only if a port is installed and reports a help desk; otherwise `false`.

## Relationships
The neighbor files are listed only as graph neighbors. This file imports nothing, and the only link visible here is the barrel note below.
- `src/modules/zammad/module.ts` is, per the file's docs, the kind of module that installs the port from `onRegistered`. The file does not name it, so check there for the actual call.
- `src/modules/tasks/services/index.ts` is the barrel. By the docs it publishes `registerContactDelivery` but not `contactDelivery`.
- `src/modules/tasks/services/contact.ts` and `personal-data.ts` are plausible consumers of `contactDelivery()` and `supportMailboxIsHelpdesk()` (to-do filing, link-only mail, erasure notice), but this file does not show it.

## Notes
- State is a single module-level variable, set once at boot. Registering again replaces the port.
- When the mailbox is a help desk, the mail to it carries only a link: no customer data and no `Reply-To`. The erasure notice is not sent.
- A honeypot catch never reaches the port and stays local.
- `suspectedSpam` is never set for a honeypot catch.
- Sibling modules are meant to ask `tasks` to file a contact, never to use the port directly. That is why the barrel omits `contactDelivery`.
- See `docs/modules/tasks-lifecycle.md#lifecycle`.
