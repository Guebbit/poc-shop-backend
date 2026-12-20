---
type: reference
audience: [developer, operator]
---

# Zammad advisories

`zammad-advisories.yml` asks GitHub, daily, whether a published Zammad security advisory covers the image pinned
in `compose.production.yaml`. Only the shop carries the Zammad module and its pin. How it reads the advisories, the
remediation windows and the by-hand command are owned by
[Security releases](../operate/zammad.md#security-releases).

## What it catches

An exposed pin, or an advisory range the script cannot read. Why Dependabot cannot is in [Security releases](../operate/zammad.md#security-releases).

| Exit code | Meaning                                                          |
| --------- | ---------------------------------------------------------------- |
| 0         | The pin is not covered by any published advisory.                |
| 2         | Exposed: a published advisory covers the pin.                    |
| 1         | The watcher could not decide (network, parse, unreadable range). |

```mermaid
flowchart LR
    Cron["daily cron"] --> Script["scripts/security/zammad-advisories.ts"]
    Script --> Gh["GitHub's Zammad advisories"]
    Script --> Pin["pin in compose.production.yaml"]
    Script --> Exit{"exit code"}
    Exit -- "0" --> Green["green; closes the issue"]
    Exit -- "1 or 2" --> Issue["tracking issue opens or updates"]
```

## Tools

[GitHub security advisories](https://docs.github.com/en/code-security/security-advisories) for the
[Zammad repository](https://github.com/zammad/zammad/security/advisories).

## Example

`.github/workflows/zammad-advisories.yml`:

```yaml
on:
    schedule:
        - cron: '15 5 * * *'
    workflow_dispatch:
```

## When it runs

Daily at 05:15 UTC, and on demand ([CI calendar](./ci-calendar.md#shop-only)).

## Commands

| Command                                      | Effect                                        |
| -------------------------------------------- | --------------------------------------------- |
| `npm run tool -- security:zammad-advisories` | The check by hand; exits 2 on an exposed pin. |
