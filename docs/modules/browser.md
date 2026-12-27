---
type: concept
audience: [developer]
---

# browser

The one headless Chromium the app owns: it turns our own HTML into a PDF for the modules that print.

::: tip At a glance
**Owns** — launching Chromium through `puppeteer-core`, the render slots and queue, the 30-second
render limit, `PUPPETEER_EXECUTABLE_PATH`, and the shutdown wait. No routes and no collection.
**Depends on** — nothing. `invoicing` calls `renderHtmlToPdf` from its barrel.
**Breaks if you change** — the render bounds (two at once, ten waiting, 30 seconds), which
`invoicing`'s `503` and its rate limit are sized against, or the `data:`-only request guard below.
:::

## Its neighbourhood

<!-- module-graph:browser:start -->

_Solid arrows are imports. Dotted arrows are domain events — the return path an import
graph cannot see._

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 60}}}%%
flowchart LR
    browser["browser<br/><i>this module</i>"]
    invoicing["invoicing"]

    invoicing --> browser

    classDef core fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef supporting fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef generic fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef centre fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
    class invoicing supporting;
    class browser centre;
```

<!-- module-graph:browser:end -->

## Our own HTML only {#our-own-html-only}

Chromium runs with `--no-sandbox` and `--disable-setuid-sandbox`, because a container grants no kernel
privileges for its own sandbox. That is safe only while the HTML printed is ours. The barrel's contract
is therefore **our own HTML only**: a caller passes the output of one of our templates, never a page
or a fragment written by someone else.

Two limits sit behind that rule, as a second line and not as a licence: JavaScript is off for every
page, and every request except an inline `data:` URL is refused, so a template injection cannot turn
the renderer into a probe of the host's network.

## What it does {#renders}

Each render launches its own browser, prints, and closes it. At most two run at once and ten more wait;
the next is refused with `ServiceBusyError` (a `503` with `Retry-After`). One render gets 30 seconds in
all, after which its browser is closed and its slot freed. The barrel publishes `renderHtmlToPdf` only;
a second renderer (an image) waits until a caller exists.

The binary is `PUPPETEER_EXECUTABLE_PATH` (default `/usr/bin/chromium-browser`), read per call. The
image has it exactly when this module is present: both Dockerfile stages copy this module's
`module.yaml` when it exists and install Chromium only then, so a tier without the folder ships none. See
[Docker and Podman](../build/docker-and-podman.md) and [Fork tiers](../build/fork-tiers.md).

## PDF pipeline {#pdf-pipeline}

```mermaid
flowchart LR
    Controller[Invoice controller] --> HTML[Render EJS to HTML]
    HTML --> Puppeteer[puppeteer-core launches browser]
    Puppeteer --> PDF[Return PDF stream]
    PDF --> Response[HTTP response]
```

## Shutdown {#shutdown}

A process that exits mid-render orphans the Chromium it launched and leaves its profile on disk. The
module sets `AppModule.settle`, and `shutdownInfra` runs every module's hook after the server drains,
each given a quarter of `NODE_GRACEFUL_SHUTDOWN_TIMEOUT_MS`. A hung render cannot hold the exit: the
wait ends at that budget and the stores behind it still close. Both the web and the worker process
pass their modules to `createStop`.

## Libraries

`puppeteer-core` is this module's, and also read by `scripts/testing/helpdesk-legacy-ui.ts`, the
`zammad` drill tool that `docker/helpdesk-drill.sh` runs. See
[Package Dependencies](../reference/package-dependencies.md) for where it sits among everything else.

| Library                   | Maintained                | What it costs you                                                                                                 |
| ------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `puppeteer-core` (chosen) | active, typed, Apache-2.0 | no browser of its own: the image installs Chromium, which is why the Dockerfile adds it only where this module is |
| `puppeteer`               | active, same project      | downloads about 150 MB of Chromium at install time, into every image and every CI run                             |
| a PDF library             | varies                    | lays out boxes itself: the invoice's HTML and CSS would be written twice, once for the page and once for print    |

## Chromium and its renders

`puppeteer-core` does **not** download Chromium. You must either install a system browser and point Puppeteer at it, or swap to the full `puppeteer` package. Without an executable, `GET /orders/{id}/invoice`, `/credit-notes/{creditNoteId}` and `/debit-notes/{debitNoteId}` all answer `500` — see [Hosting](../operate/hosting.md) and the `runtime` stage of `docker/Dockerfile`, which installs Chromium where the `browser` module is. The placed-order email carries no invoice at all (nothing is invoiced yet at that point), so it is unaffected either way.

**In this repo.** Owned by the `browser` module and used for invoice, credit-note and debit-note PDFs (`GET /orders/:id/invoice`), rendered on first download. The image builders install Chromium where the `browser` module is present, so the container has a browser available. Without `PUPPETEER_EXECUTABLE_PATH` pointing at a browser binary the invoice endpoint will error at request time; the rest of the API keeps running.

**Renders are bounded, and a finished PDF is kept.** At most two Chromium processes run at once, up
to 10 more renders wait, and the next is refused with `503` + `Retry-After` instead of queueing
without limit; one render gets 30 seconds in all, after which its browser is closed and its slot
freed. An invoice, credit note or debit note is rendered on its first download and then read from a
private directory for `NODE_INVOICE_PDF_RETENTION_DAYS` — see [Invoicing](invoicing.md#downloading-a-document).

**Chromium inside the hardened container.** Production's `app` runs on a read-only filesystem with a
256 MB `noexec` tmpfs at `/tmp`. Two settings in `launchOptions` (`browser/services/pdf.ts`) and one default fit that shape:

| Setting                   | Why                                                                                                                                                              |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| a `HOME` made per render  | Chromium's crash handler aborts the launch without a writable one; the directory is deleted after the render, so crash data never outlives it or reaches another |
| `--disable-dev-shm-usage` | shared memory lands in `/tmp` instead of a 64 MB `/dev/shm`                                                                                                      |
| Puppeteer's profile dir   | its own default, under `/tmp`: about 9 MB with two concurrent renders, nothing in `/dev/shm`                                                                     |

**Shutdown waits for a render in flight.** A caller downloading an invoice or credit note can have
a process reach its exit mid-render. Exiting there orphans the Chromium it launched, and its
temporary profile stays on disk. `shutdownInfra` therefore runs every module's `settle` hook, and
`browser`'s waits for every render already started — bounded by a quarter of the graceful-shutdown timeout, so
a hung browser cannot hold the exit hostage and the stores behind it still get their turn to close.

Chromium receives HTML through `setContent`, **never a URL**, and every value the invoice template
prints goes through `<%= %>` — `src/modules/browser/services/pdf.ts`,
`src/modules/invoicing/templates/documents/invoicing.document.ejs`.

**The invoice's look and its logo.** The page may fetch nothing from the network, so the invoice logo is an inline `data:` URI and its styles live in the module's own template; see [How the PDF looks](invoicing.md#the-pdf).

## Read next

- [Email and rendering](../understand/email-and-rendering.md) — the mail side of rendering
- [invoicing](./invoicing.md) — the one caller
- [Modules overview](./start.md) — the whole context map
