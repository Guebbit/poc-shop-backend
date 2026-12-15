---
source: src/modules/zammad/client.ts
source_sha256: 79f65f43ed1f4ad69e9a06751554340c4f267b477121db430e72280994238345
context_sha256: ff4bcb5b9a417a894cabbb33f5c9bd5beabbb3dfd424f8fc39387c6edd11df66
generated_at: 2026-12-14T15:07:34.192399+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/client.ts

## Purpose
The Zammad adapter: the only file that speaks HTTP to Zammad. It wraps `fetch` with a hard timeout, validates every answer with Zod, and reports failures through a single error type that says whether the outcome is unknown. It is never called inside a request. The hand-over and the profile sync call it from a sweep.

## Key elements
- `ZammadRequestError`: an `Error` carrying `unclear` and an optional `status`.
  - `unclear: true` means Zammad may have done the work (timeout, 5xx, 429, unreadable or unexpected 2xx answer). A create must then look the ticket up before it retries.
  - `unclear: false` means Zammad refused the call and nothing happened.
- `callZammad(settings, method, path, body, schema, options)`: the generic call.
  - It sends the request to `<url>/api/v1<path>` with `Authorization: Token token=…` and JSON headers.
  - Limits: a 5 s `AbortSignal.timeout`, `redirect: 'error'`, and a 1 MiB response cap that `options.capBytes` can raise.
  - It drains non-OK bodies without logging them and parses OK answers with the given schema.
  - Supported verbs are `GET`, `POST` and `PUT`.
- `CreatedTicket`: `{ id, customerId, refKept }`. `refKept` is `false` when the answer did not echo our `request_ref`, which means `zammad:setup` never ran.
- `TicketRequest`: the input for a ticket. It holds the customer email, name, subject, message, category, reference, `senderVerified`, `requestRef` (the dedup stamp), `accountLink` and `suspectedSpam`.
- `createTicket(request)`: reads settings via `zammadSettings()` and rejects with a non-unclear error if Zammad is not configured.
  - It POSTs `/tickets` with one `web` customer article. The message is HTML-escaped with newlines turned into `<br>`.
  - The sender name goes through `safeName`, which keeps letters, numbers, spaces and `.'-`.
  - It always sends `customer_id: "guess:<email>"` and never a stored id.
  - For `suspectedSpam` it first tries to create the ticket closed, with the `X-Zammad-Suppress-Notifications` header. If Zammad refuses that with a 4xx, it creates the ticket open and closes it in a second call. The listing cuts off after that point.
- `markSpam(settings, ticket)`: tags a created ticket with `SPAM_TAG` through `addTicketTag`. Any failure is rethrown as unclear.
- `finishSpamTicket(settings, ticket)`: closes the ticket (through `closeTicket`), then tags it. It is safe to repeat, and it finishes a ticket an earlier lost attempt left behind.
- `searchAnswer` and `ticketAnswer`: Zod schemas for ticket answers. `request_ref` is nullish.
- `closeTicket`, `addTicketTag` and `SPAM_TAG` are used here but defined beyond the visible part of the file.

## Relationships
- `src/modules/zammad/config.ts`: `zammadSettings()` supplies the URL, token and group. The `ZammadSettings` type is used for every call.
- `src/infrastructure/http/read-capped-body.ts`: `readCappedJson` and `readCappedBytes` read the size-capped response body.
- Per the module docs, the hand-over and profile sync (`src/modules/zammad/services/handover.ts`, `src/modules/zammad/services/profile-sync.ts`) are the callers. The other `src/modules/zammad/services/*` files (`erase-job.ts`, `export-section.ts`, `retention.ts`, `setup.ts`) and `src/modules/delivery/services/act.ts` are also listed as graph neighbors of this file. The visible portion does not show how they use it.
- The `src/modules/zammad/tests/real-zammad/*` files are neighbors of this file. The visible portion does not show how they use it.

## Notes
- The file does no tracing, because `fetch` is not instrumented. No URL or customer address reaches a span.
- There is no SSRF guard, because the URL is the operator's own internal address.
- Error messages never include the request body or Zammad's response text, since either can echo customer input.
- Failures of any step after the ticket exists are re-thrown as unclear via `unclearAfterCreate`, whatever Zammad said. The retry must find the ticket by `request_ref` and never file a second one.
- Docs: `docs/modules/zammad.md#the-hand-over`.
