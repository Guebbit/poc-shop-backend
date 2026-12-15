---
source: src/kernel/events.ts
source_sha256: 631fcb34548cf2304b595495dd782db3ddbc6129ebe6e36abf6cdffaaf6911bf
context_sha256: b21dc06f8652c108d8db1ba21c4a9b668fd0c841162a10b66a078bb125a54e22
generated_at: 2026-12-14T11:20:08.806191+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/events.ts

## Purpose
In-process domain event bus. It lets two modules communicate when neither can import the other, which keeps the import graph acyclic (`no-circular` in `.dependency-cruiser.cjs`). It is not a broker: it has no durability, retry or replay.

## Key elements
- `onDomainEvent(name, handler)` subscribes a handler to an event name. The handler gets the typed payload and a `DomainEventMeta`, and may be async. Modules should call it from their `subscribe()` hook, not at import time.
- `emitDomainEvent(name, payload, meta = {})` runs the handlers for that name sequentially, awaiting each in subscription order. A handler that throws is logged with `logger.error` and the remaining handlers still run. It resolves `true` if every handler resolved and `false` if any threw.
- `DomainEventMeta` has two optional fields, `eventId` and `aggregateId`. `eventId` is the outbox row's id and is stable across redeliveries. `aggregateId` is the outbox row's `aggregateId`. Both are absent for a plain emit.
- `markDomainEventsWired()` and `domainEventsWired()` set and read a module-level `wired` flag. It records whether modules have subscribed in this process.
- `resetDomainEvents()` clears all handlers and resets `wired`. It exists as a test seam.
- Type re-exports `DomainEventMap` and `DomainEventName` come from `@types`. They are generated from the `domain-events` section of `asyncapi.yaml` (each module's `asyncapi.domain-events.yaml`).

## Relationships
- `src/infrastructure/adapters/logger.ts`: provides the `logger` used to report handler failures.
- `src/kernel/outbox.ts`: the outbox relay is the only caller that passes `meta`. It uses the boolean returned by `emitDomainEvent` to decide whether to redeliver a row. It also reads `domainEventsWired()` so it doesn't dispatch where nothing is subscribed.
- `src/kernel/registry.ts`: `registerModules` calls `markDomainEventsWired()` once every module's `subscribe()` has run. `resolvePublicEvents` only learns event names at runtime, so it casts to `DomainEventName` before calling `onDomainEvent`.
- `src/modules/account/events.ts`, `src/modules/account/module.ts`, `src/modules/api-keys/module.ts`, `src/modules/cart/events.ts`, `src/modules/cart/module.ts` and `src/modules/cart/services/cleanup.ts`: modules subscribe to and emit domain events through this bus.
- The integration tests under `src/modules/account/tests/integration/` (`consent-withdrawal`, `erasure-ledger`, `purge-deletions`, `staff-restore`) and `src/modules/api-keys/tests/integration/` (`api-keys`, `outcomes`) exercise the bus.

## Notes
- New events are declared in the AsyncAPI files, never in this file.
- A failing handler never rolls back or fails the emitter. Callers that ignore the return value get fire-and-continue behaviour.
- Emitters should fire past-tense events only after their own write lands, because handlers are awaited.
- Handler state is module-level, so it is shared across the whole process.
- `resetDomainEvents` ships in production code, and nothing stops application code from calling it and silently unsubscribing every module.
- Subscribe in `subscribe()` hooks so that `src/modules.ts` decides which handlers are live.
- Further reading: `docs/understand/events-and-logging.md`.
