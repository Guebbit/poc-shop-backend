---
source: src/kernel/events.ts
source_sha256: 631fcb34548cf2304b595495dd782db3ddbc6129ebe6e36abf6cdffaaf6911bf
context_sha256: c348f6838ffafa68d597244597d57a42f71391d7f4c8f78b5baf6305dabd12ac
generated_at: 2026-12-19T11:07:28.900542+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/events.ts

## Purpose
An in-process domain event bus. It lets two modules communicate when neither can import the other, which would otherwise break the acyclic import graph (`no-circular` in `.dependency-cruiser.cjs`). It is not a broker: it has no durability, retry or replay.

## Key elements
- `onDomainEvent(name, handler)` subscribes a handler to one event name. The handler receives the typed payload and a `DomainEventMeta`, and it may be async. Handlers are meant to be registered from a module's `subscribe()` hook, not at import time.
- `emitDomainEvent(name, payload, meta = {})` runs the handlers for that name **sequentially and awaited**, in subscription order. It returns `true` if every handler resolved and `false` if any threw.
  - A throwing handler is logged with `logger.error` and does not stop the remaining handlers or the emitter.
- `DomainEventMeta` is optional metadata that travels beside the payload.
  - `eventId` is the outbox row's id, stable across redeliveries.
  - `aggregateId` is the outbox row's `aggregateId`.
  - Both are absent for a plain in-process emit.
- `markDomainEventsWired()` and `domainEventsWired()` set and read a module-level flag recording whether modules have subscribed in this process.
- `resetDomainEvents()` clears all handlers and the wired flag. It is a test seam.
- `DomainEventMap` and `DomainEventName` are re-exported from `@types`, so callers need only one import for the bus and its types.

## Relationships
- `src/infrastructure/adapters/logger.ts`: the logger used to report handler failures.
- `src/kernel/outbox.ts`: the outbox relay passes `meta` and uses the boolean return of `emitDomainEvent` to decide whether to redeliver a row. It also reads `domainEventsWired()`, so it does not dispatch in a process where nothing is subscribed and mark the row published.
- `src/kernel/registry.ts`: `registerModules` calls `markDomainEventsWired()` after every module's `subscribe()` has run. `resolvePublicEvents` learns event names at runtime and casts them to `DomainEventName` before calling `onDomainEvent`.
- `src/modules/account/module.ts`, `src/modules/account-tasks/module.ts`, `src/modules/account/events.ts` and `src/modules/account-tasks/services/tasks.ts`: the module and service code in the neighbor list. Modules subscribe to and emit events through this bus.
- The integration tests under `src/modules/account/tests/integration/` and `src/modules/account-tasks/tests/integration/` exercise the bus. `resetDomainEvents` exists so that suites registering modules per case don't accumulate handlers.
- `docs/understand/events-and-logging.md` is the primary documentation for this file. `domain-layer.md` and `layers.md` in the same folder also relate to it.

## Notes
- Event names and payload types are generated from the `domain-events` section of `asyncapi.yaml`, which pulls from each emitting module's `asyncapi.domain-events.yaml`. Declare a new event there, not in this file.
- Handler errors are swallowed on purpose. A failing listener must not roll back an operation that was already authorised. Callers that ignore the return value get fire-and-continue behaviour.
- The code comments say emitters fire past-tense events only after their own write lands.
- `resetDomainEvents` ships in production code. Nothing prevents application code from calling it and silently unsubscribing every module.
- Handlers are stored in a module-level `Map`, so the bus state is per-process.
