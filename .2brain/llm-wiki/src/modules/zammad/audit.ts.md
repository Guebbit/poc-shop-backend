---
source: src/modules/zammad/audit.ts
source_sha256: c4c71e8c51ffdb29bb3cdfb29b81390358f62147a45b233b725491f032fed8ba
context_sha256: 8ca53b9d07dffc028d07369d5709ef6515aef127f9b5bfd21310ecdb6d8f1410
generated_at: 2026-12-14T15:07:16.134873+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/audit.ts

## Purpose
Declares the audit actions the Zammad module emits and registers them into the app-wide audit action type by declaration merging. Currently there is one action: the restoration log written when erasures are replayed after a Zammad restore. ISO/IEC 27701 asks for this log whenever erasures are applied again after a restore. The file's header points to `src/modules/account/audit.ts` for the rationale behind the augmentation pattern, and to `docs/operate/zammad.md#restore`.

## Key elements
- `zammadAuditActions`: a `const` object of action strings, keyed by event.
  - `ZAMMAD_ERASURES_REPLAYED` = `'zammad.erasures.replayed'`. It is fired when `zammad:replay-erasures` sets erase jobs completed since a Zammad dump back to pending, so the worker files the deletion tasks again. Its `metadata` holds who restored, the dump's time, and how many jobs were reopened.
- `declare module '@infrastructure/observability/audit'`: augments `AuditActionMap` with a `zammad` entry. Its type is the union of the values of `zammadAuditActions`.

## Relationships
- `src/modules/zammad/module.ts`, `src/modules/zammad/services/erase-job.ts` and `src/modules/zammad/tests/integration/replay.test.ts` are listed as neighbors in the dependency graph. The file itself shows no imports or exports used by them. It only exports `zammadAuditActions`, so those files presumably reference that constant.
- The file extends `AuditActionMap` from `@infrastructure/observability/audit`.

## Notes
- The `as const` assertion keeps the values as string literals. The `AuditActionMap` union depends on this.
- A new Zammad audit action only needs to be added to `zammadAuditActions`. The `zammad` key in the map picks it up automatically.
