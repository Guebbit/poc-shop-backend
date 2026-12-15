---
source: src/modules/account/asyncapi.internal.yaml
source_sha256: 8d10608a20725e79d10a0b467fd302f4a8d6ecd2b50b886a8aa6e3822079b4dd
context_sha256: 270fa87b0a20afb4e1689824dc3a36082794db543f1c91cc06d3bb43497e0566
generated_at: 2026-12-14T11:26:22.222268+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/asyncapi.internal.yaml

## Purpose
An AsyncAPI fragment describing the account module's private queue for personal-data export jobs. Per its own header comment, it is merged only into `asyncapi.yaml`, never into a public variant, so the paired frontend never sees it. It declares no `asyncapi`, `info` or `servers` of its own.

## Key elements
- **Channel `worker.account.export`**: the export job queue. It binds to the `rabbitmqLocal` server, which the shared contract `asyncapi.workers.yaml` declares, and carries `AccountExportJobMessage`.
- **Operation `workerAccountExportPublish`** (`action: receive`): enqueues one account's export build. `POST /account/export` publishes one message per request. At most one job per account is outstanding, because there is one live export per account. The job carries the subject the request saw, so the file reflects what the caller was entitled to at request time.
- **Operation `workerAccountExportConsume`** (`action: send`): the worker collects each section, writes it to the private export store, and mails the link. Only one section is held in memory at a time. A failure marks the record `failed`. A record still `building` past the job's time limit also counts as `failed`.
- **Message `AccountExportJobMessage`** (title "Account export job"): its payload is `AccountExportJobPayload`.
- **Schema `AccountExportJobPayload`**: a strict object (`additionalProperties: false`) with three required string fields:
  - `exportId`: the `accountexports` row the job fills in. The row is created as `building` before the job is published, so a lost message still leaves a queryable trace. The row is the source of truth for everything else (Claim Check pattern).
  - `userId`: the account being exported. The job reads the address from the account itself. The message never names the mailbox.
  - `locale`: the language the mail is written in.

## Relationships
- `src/modules/account/module.ts` is the account module that this contract describes. Per the file's own text, the account module's consumer builds the export file, and `POST /account/export` publishes the jobs.

## Notes
- This is a fragment, so it is excluded from the `lint:asyncapi:modules` glob. It is validated only as part of the bundled output via `npm run lint:asyncapi`.
- The `receive` and `send` actions are written from the broker's point of view, so "publish" is `receive` and "consume" is `send`.
- Payloads carry identifiers only. Large or sensitive data is looked up from the `accountexports` row and the account itself.
- It follows the same private-queue convention as the webhooks module's internal AsyncAPI fragment, as the header comment notes.
