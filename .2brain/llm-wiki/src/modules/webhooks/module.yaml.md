---
source: src/modules/webhooks/module.yaml
source_sha256: 0cc70d29795c6faee10572e740a8f2617f157727a04d670d0830be99d7e74ee6
context_sha256: 4c0ed359d1c2f76803a8803cfa5edec8608ea48daa46d1af034afbc0c80bebac
generated_at: 2026-12-14T14:54:02.306866+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/module.yaml

## Purpose
Module manifest for the webhooks module, which handles "Outbound event delivery to a subscriber's own URL." It declares the module's metadata (subdomain, tags, dependencies) and its scheduled background job.

## Key elements
- `summary`: one-line description of the module.
- `subdomain: generic`: the module's subdomain classification.
- `tags: [tier:core]`: marks the module as core tier.
- `dependsOn: []`: the module declares no dependencies on other modules.
- `jobs.sweepWebhookRetries`: the only job, named `sweep:webhook-retries`.
  - `schedule: '* * * * *'`: runs every minute. The comment says the sweep interval is the retry granularity.
  - `staleAfter: none`: no staleness threshold is set for this job. The comment says the `WebhookRetriesStalled` alert watches the sweep instead.
  - `summary`: re-enqueues a webhook delivery whose `nextAttemptAt` has come. It is described as the other half of the delayed-retry story.

## Relationships
- `alerts.yaml`: the comment on `staleAfter` points to the `WebhookRetriesStalled` alert, which monitors this sweep. That alert presumably lives there, though the file's content isn't shown here.
- `module.ts`: the sibling TypeScript file for the same module. This YAML declares the job, and the implementation would be expected there, but the content isn't visible here.
- `rules.yaml` and `asyncapi.internal.yaml`: neighbors in the same module directory. This file does not reference them directly.

## Notes
- Because `staleAfter` is `none`, stalls in the retry sweep are caught only by the dedicated alert. There is no threshold-based staleness check on the job.
- Retry timing can't be finer than one minute, since the schedule is a per-minute cron.
