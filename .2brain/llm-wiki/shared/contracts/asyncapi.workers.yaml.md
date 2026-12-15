---
source: shared/contracts/asyncapi.workers.yaml
source_sha256: 265fd17980cb2d1d6bec9c73fc82b4d8f6d91b45e770259875473edc2816725f
context_sha256: 82809196646e72c175a6b9d9f66676ed4720602a634c27b39ed0f1ae0049e3bc
generated_at: 2026-12-14T10:36:56.149905+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/contracts/asyncapi.workers.yaml

## Purpose
A standalone AsyncAPI 3.0.0 document for the `worker.*` job queues that belong to no domain (e.g. sending email, digesting images). It sits beside the root contract rather than inside a module, because these queues make sense even in an app with no modules. Webhook delivery is deliberately excluded: it is webhooks' own queue (`src/modules/webhooks/asyncapi.internal.yaml`).

## Key elements
- **Server `rabbitmqLocal`**: AMQP broker at `localhost:5672`. It is declared here because this is the only section whose channels bind to it. That keeps the broker out of the public bundle an API client shares, which merges the shared sections only.
- **Channels**:
  - `worker.email.send`: ordinary email jobs.
  - `worker.email.urgent`: mails a person is waiting on, such as verification links, password resets, 2FA codes, export-ready links and account-deletion links. It uses the same message as `worker.email.send` but has its own consumer, so ordinary backlog never delays it.
  - `worker.image.digest`: quarantined uploads to be digested.
- **Operations**: each queue has a `...Publish` operation (`action: receive`) and a `...Consume` operation (`action: send`), both pointing at one shared message.
  - Email: `workerEmailPublish`, `workerEmailConsume`.
  - Urgent email: `workerEmailUrgentPublish`, `workerEmailUrgentConsume`.
  - Image digest: `workerImageDigestPublish`, `workerImageDigestConsume`.
- **Messages**: `EmailJobMessage` (payload `EmailJobPayload`) and `ImageDigestJobMessage` (payload `ImageDigestJobPayload`).
- **`EmailJobPayload`**: required `request`, `templateName` and `data`; optional `from`.
  - `request` is titled `EmailRequest`, a closed object (`additionalProperties: false`) with required `to`. Optional fields are `subject`, `text`, `html`, `replyTo`, `noReplyTo`, `messageId` and `inReplyTo`. `messageId` and `inReplyTo` are pattern-restricted to `<local@domain>` form.
  - `data` holds the already-translated template values, so no locale travels with the job.
- **`ImageDigestJobPayload`**: required `collection` (a registry key, not a raw Mongo collection name), `documentId` and `key` (the opaque key from `imageStore.quarantine()`). The visible content cuts off partway through `key`'s description.

## Relationships
- `shared/contracts/asyncapi.root.yaml`: this file is the async counterpart of the root's system-level contract. Unlike the root, it is a standalone AsyncAPI document.
- `shared/contracts/spectral.asyncapi.modules.yaml`: `npm run lint:asyncapi:modules` validates this file exactly as it does a module's contract. That is why `info` exists.
- `scripts/audit/spec-gaps/SKILL.md`: listed as a graph neighbor, but the visible content shows no direct interaction.

## Notes
- Direction is read from `action`, not from a second message declaration. `receive` means the application receives the enqueue request. `send` means it hands the job to the worker.
- The broker is an optimisation on the email path, never the system of record. If it is unavailable, the message is sent inline or held in a durable fallback queue, so it is never dropped.
- The email consumer acknowledges only after the transport accepts the message. Render failures are retried up to `NODE_QUEUE_MAX_ATTEMPTS`, then parked in the dead queue. No mail is sent before the render succeeds.
- The image writeback is conditional on `pendingImageKey` still matching `key`, so a stale or superseded job cannot overwrite a later upload.
- The `title: EmailRequest` on the inline object keeps Modelina from generating an `AnonymousSchemaN` name that would be renumbered whenever an unrelated schema is added.
- `templateName` is an outbox name without a file extension. It is shared with the twin backend, which renders a different engine.
