---
type: concept
audience: [developer, architect]
---

# Events & Logging

Seven things in this codebase can be described as "recording that something happened", and they
are easy to confuse — several live side by side in `src/infrastructure/observability/`, and three of them
are declared in the same `asyncapi.yaml`. This page is the map: what each one is, where it ends
up, who reads it, and which to reach for.

If you only remember one thing: **pick by who reads it**, not by what happened.

## Seven signals, four destinations

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 35, 'rankSpacing': 60}}}%%
flowchart LR
    LOG["logger"] --> STDOUT["stdout"]
    AUDIT["emitAuditEvent"] --> STDOUT
    AUDIT -.-> MONGO[("a fork's Mongo<br/>auditlogs")]
    STDOUT --> LOKI[("Loki")]

    ANALYTICS["emitAnalyticsEvent"] --> SINK[("Umami / PostHog")]
    METRICS["metric counters"] --> PROM[("Prometheus")]
    TRACES["withSpan"] --> TEMPO[("Tempo")]

    QUEUE["enqueueEmail<br/>publishToQueue"] ==> RMQ["RabbitMQ · workers"]

    classDef sig fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef sink fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef cross fill:#ede9fe,stroke:#7c3aed,color:#111827;
    class LOG,AUDIT,ANALYTICS,METRICS,TRACES,QUEUE sig;
    class STDOUT,LOKI,MONGO,SINK,PROM,TEMPO sink;
    class SSE,RMQ cross;
```

The thick arrows are the two that **cross a process boundary** and can therefore fail, retry or
arrive late. Everything else is a one-way recording that never comes back — which is why none of
them belongs on a code path whose correctness depends on the write succeeding.

## The signals at a glance

| Signal                | Entry point                                                             | Where it goes                                            | Who reads it               | Detailed page                                                               |
| --------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------- | -------------------------- | --------------------------------------------------------------------------- |
| **Application log**   | `logger` — `@infrastructure/adapters/logger`                            | stdout → Alloy → Loki                                    | you, debugging             | [Winston & Audit Logs](../operate/winston.md)                               |
| **Audit trail**       | `emitAuditEvent` — `@infrastructure/observability/audit`                | `auditLogger` → stdout → Loki, **and** Mongo `auditlogs` | admins, compliance         | [Winston & Audit Logs](../operate/winston.md#audit-events)                  |
| **Product analytics** | `emitAnalyticsEvent` — `@infrastructure/observability/analytics`        | Umami (default), PostHog, or none                        | product, marketing         | [Product Analytics](./analytics.md)                                         |
| **Metrics**           | counters in `metrics-http.ts` / each module's `metrics.ts`              | Prometheus registry → `GET /observability/metrics`       | ops, alerting              | [Prometheus](../operate/prometheus.md)                                      |
| **Traces**            | `withSpan` — `@infrastructure/observability/tracer`                     | OTel Collector → Tempo                                   | you, debugging across hops | [OpenTelemetry](../operate/opentelemetry.md) · [Tempo](../operate/tempo.md) |
| **Live metrics feed** | `streamObservabilityMetrics` — `@modules/observability/services/stream` | SSE frames on `GET /observability/events`                | the admin dashboard        | [Frontend Observability](../operate/frontend-observability.md)              |
| **Queue jobs**        | `enqueueEmail`, `publishToQueue` — `@infrastructure/adapters/*`         | RabbitMQ → `src/infrastructure/adapters/*.worker.ts`     | the workers themselves     | [RabbitMQ](./rabbitmq.md) · [Email & PDF](./email-and-rendering.md)         |

Alloy, Loki and Prometheus in the table are the host monitoring every tier ships ([Monitoring and alerts](../operate/first-deploy-monitoring.md)); Tempo and Grafana are core's (the operate page "Add the app layer from core").

Only the last two cross a process boundary. The rest are one-way recordings that never come back.

## Which one do I want?

- **"I need to see what the code did when this broke."** Application log, and the `trace_id` on
  the line to jump into the trace. Never audit — audit has a closed vocabulary and adding to it
  for debugging pollutes a compliance record.
- **"Someone did something security-relevant, and I may need to prove it later."** Audit.
  Permission denials, admin writes.
- **"I want to know how users behave."** Analytics. Views, searches, funnel steps.
- **"I want to know how the system is holding up."** Metrics.
- **"This work should not block the response."** Queue job.

The overlap that catches people out is audit vs analytics. A note published is both an analytics event and an audit action, and both should exist: one answers
"how many notes this week", the other answers "who published this, from which IP". They
are different questions with different retention rules and different readers.

## Audit is the one with two destinations

Everything else here has a single sink. Audit has two, on purpose:

```
emitAuditEvent()
   ├─→ auditLogger (Winston) → stdout → Alloy → Loki      the compliance record
   └─→ AuditSink → a module's record → Mongo auditlogs        the queryable copy (where a module registers a sink)
```

The **log** is the source of truth. It is append-only, shipped off the box, and is what an
auditor is shown.

The **Mongo collection** exists so a module that serves an audit read can answer "what has actor X done"
from the API, with no log backend wired up. With no sink registered there is no such read. A sink is allowed to fail: if the write rejects, the
request continues and the log line has already gone out.

Why a sink rather than a direct call — `src/infrastructure/**` is the bottom of the dependency graph and
`eslint-plugin-boundaries` forbids it from reaching up into `@modules/*`, where the audit repository
lives. So `audit.ts` declares
the port and a module registers the implementation at boot
(`registerAuditSink`), the same shape as `ImageStore`. The practical payoff: swapping the
destination touches one line there, not every call site.

### Every action

`npm run regenerate`, checked by `npm run check:contracts`. Every action this build can emit, its owning
module, and, where a call site names one, the `targetType` it audits. `—` means no call site
attaches a target; `(varies)` means the action is fired against more than one, from a generic
helper that takes the target as a runtime parameter.

<!-- audit-actions:start -->

| Module            | Action                                         | Value                                          | Target type            |
| ----------------- | ---------------------------------------------- | ---------------------------------------------- | ---------------------- |
| `access`          | `ROLE_ASSIGNED`                                | `access.role.assigned`                         | —                      |
| `access`          | `ROLE_REVOKED`                                 | `access.role.revoked`                          | —                      |
| `account`         | `AUTH_2FA_BACKUP_CODES_REGENERATED`            | `auth.two_factor.backup_codes_regenerated`     | —                      |
| `account`         | `AUTH_2FA_CHALLENGE_FAILED`                    | `auth.two_factor.challenge_failed`             | —                      |
| `account`         | `AUTH_2FA_CODE_SENT`                           | `auth.two_factor.code_sent`                    | —                      |
| `account`         | `AUTH_2FA_DISABLED`                            | `auth.two_factor.disabled`                     | —                      |
| `account`         | `AUTH_2FA_ENROLLED`                            | `auth.two_factor.enrolled`                     | —                      |
| `account`         | `AUTH_2FA_SETUP`                               | `auth.two_factor.setup`                        | —                      |
| `account`         | `AUTH_ACCOUNT_DELETE_CANCELED`                 | `auth.account_delete.canceled`                 | —                      |
| `account`         | `AUTH_ACCOUNT_DELETE_COMPLETED`                | `auth.account_delete.completed`                | —                      |
| `account`         | `AUTH_ACCOUNT_DELETE_SCHEDULED`                | `auth.account_delete.scheduled`                | —                      |
| `account`         | `AUTH_DATA_EXPORT_DOWNLOADED`                  | `auth.data_export.downloaded`                  | `account_export`       |
| `account`         | `AUTH_DATA_EXPORT_REQUESTED`                   | `auth.data_export.requested`                   | `account_export`       |
| `account`         | `AUTH_EMAIL_CHANGE_CANCELED`                   | `auth.email_change.canceled`                   | —                      |
| `account`         | `AUTH_EMAIL_CHANGE_COMPLETED`                  | `auth.email_change.completed`                  | —                      |
| `account`         | `AUTH_EMAIL_CHANGE_REQUESTED`                  | `auth.email_change.requested`                  | —                      |
| `account`         | `AUTH_EMAIL_CHANGE_RESENT`                     | `auth.email_change.resent`                     | —                      |
| `account`         | `AUTH_EMAIL_CHANGE_UNDONE`                     | `auth.email_change.undone`                     | —                      |
| `account`         | `AUTH_EMAIL_VERIFY_COMPLETED`                  | `auth.email_verify.completed`                  | —                      |
| `account`         | `AUTH_EMAIL_VERIFY_REQUESTED`                  | `auth.email_verify.requested`                  | —                      |
| `account`         | `AUTH_ERASURES_REAPPLIED`                      | `auth.erasures.reapplied`                      | —                      |
| `account`         | `AUTH_LOGGED_OUT`                              | `auth.logout`                                  | —                      |
| `account`         | `AUTH_LOGGED_OUT_EVERYWHERE`                   | `auth.logout_all`                              | —                      |
| `account`         | `AUTH_LOGIN`                                   | `auth.login`                                   | `login_identifier`     |
| `account`         | `AUTH_OAUTH_FAILED`                            | `auth.oauth.failed`                            | —                      |
| `account`         | `AUTH_OAUTH_LINKED`                            | `auth.oauth.linked`                            | —                      |
| `account`         | `AUTH_OAUTH_UNLINKED`                          | `auth.oauth.unlinked`                          | —                      |
| `account`         | `AUTH_ONE_TIME_TOKEN_REJECTED`                 | `auth.one_time_token.rejected`                 | —                      |
| `account`         | `AUTH_PASSWORD_CHANGED`                        | `auth.password.changed`                        | —                      |
| `account`         | `AUTH_PASSWORD_RESET_COMPLETED`                | `auth.password_reset.completed`                | —                      |
| `account`         | `AUTH_PASSWORD_RESET_REQUESTED`                | `auth.password_reset.requested`                | —                      |
| `account`         | `AUTH_PROFILE_UPDATED`                         | `auth.profile.updated`                         | —                      |
| `account`         | `AUTH_REAUTH_CODE_SENT`                        | `auth.reauth.code_sent`                        | —                      |
| `account`         | `AUTH_REAUTHENTICATED`                         | `auth.reauth`                                  | —                      |
| `account`         | `AUTH_REFRESH_TOKEN_REUSE_DETECTED`            | `auth.refresh_token.reuse_detected`            | —                      |
| `account`         | `AUTH_SESSION_REVOKED`                         | `auth.session.revoked`                         | —                      |
| `account`         | `AUTH_SIGNED_UP`                               | `auth.signup`                                  | —                      |
| `account`         | `AUTH_TOKEN_REFRESHED`                         | `auth.token.refreshed`                         | —                      |
| `api-keys`        | `ADMIN_API_KEY_MINTED`                         | `admin.api_key.minted`                         | `api_key`              |
| `api-keys`        | `ADMIN_API_KEY_REVOKED`                        | `admin.api_key.revoked`                        | `api_key`              |
| `api-keys`        | `SYSTEM_API_KEYS_REVOKED_ON_COMPROMISE`        | `system.api_keys.revoked_on_compromise`        | `user`                 |
| `api-keys`        | `SYSTEM_API_KEYS_REVOKED_ON_ERASURE`           | `system.api_keys.revoked_on_erasure`           | `user`                 |
| `cart`            | `USER_CART_ITEM_REMOVED`                       | `user.cart.item_removed`                       | `product`              |
| `cart`            | `USER_CART_REORDERED`                          | `user.cart.reordered`                          | —                      |
| `delivery`        | `ADMIN_FULFILLMENT_ORDER_HELD`                 | `admin.fulfillment_order.held`                 | —                      |
| `delivery`        | `ADMIN_FULFILLMENT_ORDER_RELEASED`             | `admin.fulfillment_order.released`             | —                      |
| `delivery`        | `ADMIN_ORDER_DELIVERED`                        | `admin.order.delivered`                        | `order`                |
| `delivery`        | `ADMIN_ORDER_FULFILLED`                        | `admin.order.fulfilled`                        | `order`                |
| `delivery`        | `ADMIN_ORDER_FULFILLMENT_STARTED`              | `admin.order.fulfillment_started`              | `order`                |
| `delivery`        | `ADMIN_ORDER_SHIPPED`                          | `admin.order.shipped`                          | `order`                |
| `delivery`        | `ADMIN_SHIPMENT_LOST`                          | `admin.shipment.lost`                          | `order`                |
| `delivery`        | `ADMIN_SHIPMENT_TRACKING_EDITED`               | `admin.shipment.tracking_edited`               | `order`                |
| `infrastructure`  | `SECURITY_API_KEY_REVOKED`                     | `security.api_key.revoked`                     | —                      |
| `infrastructure`  | `SECURITY_FORBIDDEN`                           | `security.forbidden`                           | —                      |
| `infrastructure`  | `SECURITY_RATE_LIMIT_HIT`                      | `security.rate_limit_hit`                      | —                      |
| `infrastructure`  | `SECURITY_REAUTH_REQUIRED`                     | `security.reauth_required`                     | —                      |
| `infrastructure`  | `SECURITY_TOKEN_INVALID_SIGNATURE`             | `security.token.invalid_signature`             | —                      |
| `infrastructure`  | `SECURITY_TOKEN_MALFORMED`                     | `security.token.malformed`                     | —                      |
| `infrastructure`  | `SECURITY_UNAUTHORIZED`                        | `security.unauthorized`                        | —                      |
| `inventory`       | `ADMIN_BACKORDER_LIMIT_SET`                    | `admin.backorder.limit.set`                    | `product`              |
| `inventory`       | `ADMIN_COMMIT_ORPHANED`                        | `admin.commit.orphaned`                        | `order`                |
| `inventory`       | `ADMIN_RESERVATIONS_SWEPT`                     | `admin.reservations.swept`                     | `reservation`          |
| `inventory`       | `ADMIN_STOCK_ADJUSTED`                         | `admin.stock.adjusted`                         | —                      |
| `inventory`       | `ADMIN_STOCK_RECEIVED`                         | `admin.stock.received`                         | —                      |
| `invoicing`       | `ADMIN_CREDIT_NOTE_CREATED`                    | `admin.credit_note.created`                    | `credit_note`          |
| `invoicing`       | `ADMIN_CREDIT_NOTE_REVERSED`                   | `admin.credit_note.reversed`                   | `credit_note`          |
| `invoicing`       | `ADMIN_CREDIT_NOTE_VIEWED`                     | `admin.credit_note.viewed`                     | `credit_note`          |
| `invoicing`       | `ADMIN_DEBIT_NOTE_VIEWED`                      | `admin.debit_note.viewed`                      | `debit_note`           |
| `invoicing`       | `ADMIN_DOCUMENT_SENT`                          | `admin.document.sent`                          | —                      |
| `invoicing`       | `ADMIN_INVOICE_LINE_CATEGORY_FIXED`            | `admin.invoice.line_category_fixed`            | `invoice`              |
| `invoicing`       | `ADMIN_INVOICE_VIEWED`                         | `admin.invoice.viewed`                         | `invoice`              |
| `invoicing`       | `ADMIN_INVOICING_SETTING_CREATED`              | `admin.invoicing_setting.created`              | `invoicing_setting`    |
| `invoicing`       | `ADMIN_INVOICING_SETTING_VIEWED`               | `admin.invoicing_setting.viewed`               | —                      |
| `locales`         | `ADMIN_LOCALE_ACTIVATED`                       | `admin.locale.activated`                       | `locale`               |
| `locales`         | `ADMIN_LOCALE_CREATED`                         | `admin.locale.created`                         | `locale`               |
| `locales`         | `ADMIN_LOCALE_DEACTIVATED`                     | `admin.locale.deactivated`                     | `locale`               |
| `locales`         | `ADMIN_LOCALE_DELETED`                         | `admin.locale.deleted`                         | `locale`               |
| `locales`         | `ADMIN_LOCALE_ENTRY_CREATED`                   | `admin.locale_entry.created`                   | `locale_entry`         |
| `locales`         | `ADMIN_LOCALE_ENTRY_DELETED`                   | `admin.locale_entry.deleted`                   | `locale_entry`         |
| `locales`         | `ADMIN_LOCALE_ENTRY_IMPORTED`                  | `admin.locale_entry.imported`                  | `locale`               |
| `locales`         | `ADMIN_LOCALE_ENTRY_UPDATED`                   | `admin.locale_entry.updated`                   | `locale_entry`         |
| `locales`         | `ADMIN_LOCALE_UPDATED`                         | `admin.locale.updated`                         | `locale`               |
| `locales`         | `ADMIN_TRANSLATION_UPDATED`                    | `admin.translation.updated`                    | —                      |
| `notes`           | `NOTE_COVER_CHANGED`                           | `note.cover_changed`                           | `note`                 |
| `notes`           | `NOTE_CREATED`                                 | `note.created`                                 | `note`                 |
| `notes`           | `NOTE_DELETED`                                 | `note.deleted`                                 | `note`                 |
| `notes`           | `NOTE_STATUS_CHANGED`                          | `note.status_changed`                          | `note`                 |
| `notes`           | `NOTE_UPDATED`                                 | `note.updated`                                 | `note`                 |
| `observability`   | `SECURITY_METRICS_TOKEN_INVALID`               | `security.metrics_token.invalid`               | —                      |
| `orders`          | `ADMIN_ORDER_ADDRESS_CORRECTED`                | `admin.order.address_corrected`                | `order`                |
| `orders`          | `ADMIN_ORDER_BILLING_CORRECTED`                | `admin.order.billing_corrected`                | `order`                |
| `orders`          | `ADMIN_ORDER_NOTE_ADDED`                       | `admin.order.note_added`                       | `order`                |
| `orders`          | `ADMIN_ORDER_NOTE_DELETED`                     | `admin.order.note_deleted`                     | `order`                |
| `orders`          | `ADMIN_ORDER_PURCHASE_HOLD_LIFTED`             | `admin.order.purchase_hold_lifted`             | `user`                 |
| `orders`          | `ADMIN_ORDER_PURCHASE_HOLD_SET`                | `admin.order.purchase_hold_set`                | `user`                 |
| `orders`          | `ADMIN_ORDER_VIEWED`                           | `admin.order.viewed`                           | `order`                |
| `orders`          | `ADMIN_ORDERS_EXPORTED`                        | `admin.orders.exported`                        | `order`                |
| `orders`          | `ORDER_CANCELED`                               | `order.canceled`                               | `order`                |
| `orders`          | `ORDER_CREATED`                                | `order.created`                                | `order`                |
| `orders`          | `ORDER_DELETED`                                | `order.deleted`                                | `order`                |
| `orders`          | `ORDER_RESTORED`                               | `order.restored`                               | `order`                |
| `orders`          | `ORDER_STATUS_OVERRIDDEN`                      | `order.status_overridden`                      | `order`                |
| `orders`          | `ORDER_UPDATED`                                | `order.updated`                                | `order`                |
| `orders`          | `SYSTEM_ORDER_PURCHASE_HOLD_FLAGGED`           | `system.order.purchase_hold_flagged`           | `user`                 |
| `orders`          | `SYSTEM_ORDER_PURCHASE_HOLD_REVIEW_CLOSED`     | `system.order.purchase_hold_review_closed`     | `user`                 |
| `orders`          | `SYSTEM_ORDER_PURCHASE_HOLD_SET`               | `system.order.purchase_hold_set`               | `user`                 |
| `payments`        | `ADMIN_PAYMENT_REFUND_CANCELED`                | `admin.payment.refund_canceled`                | `order`                |
| `payments`        | `ADMIN_PAYMENT_REFUND_REQUESTED`               | `admin.payment.refund_requested`               | `order`                |
| `payments`        | `ADMIN_PAYMENT_REFUND_SETTLED_BY_HAND`         | `admin.payment.refund_settled_by_hand`         | `order`                |
| `payments`        | `ADMIN_PAYMENT_REFUNDED`                       | `admin.payment.refunded`                       | `order`                |
| `payments`        | `PAYMENT_AMOUNT_MISMATCH`                      | `payment.amount_mismatch`                      | `payment`              |
| `payments`        | `PAYMENT_CONFIRMED`                            | `payment.confirmed`                            | —                      |
| `payments`        | `PAYMENT_FAILED`                               | `payment.failed`                               | —                      |
| `payments`        | `PAYMENT_RECONCILED`                           | `payment.reconciled`                           | `order`                |
| `payments`        | `PAYMENT_RECORDED_OFFLINE`                     | `payment.recorded_offline`                     | `order`                |
| `payments`        | `PAYMENT_REFUND_OWED_BY_HAND`                  | `payment.refund_owed_by_hand`                  | `order`                |
| `payments`        | `SECURITY_PAYMENT_WEBHOOK_INVALID_SIGNATURE`   | `security.payment_webhook.invalid_signature`   | —                      |
| `personal-tokens` | `ADMIN_PERSONAL_TOKEN_REVOKED`                 | `admin.personal_token.revoked`                 | `personal_token`       |
| `personal-tokens` | `AUTH_PERSONAL_TOKEN_CREATED`                  | `auth.personal_token.created`                  | `personal_token`       |
| `personal-tokens` | `AUTH_PERSONAL_TOKEN_REVOKED`                  | `auth.personal_token.revoked`                  | `personal_token`       |
| `personal-tokens` | `SYSTEM_PERSONAL_TOKENS_REVOKED_ON_COMPROMISE` | `system.personal_tokens.revoked_on_compromise` | `user`                 |
| `products`        | `ADMIN_PRODUCT_CREATED`                        | `admin.product.created`                        | `product`              |
| `products`        | `ADMIN_PRODUCT_DELETED`                        | `admin.product.deleted`                        | `product`              |
| `products`        | `ADMIN_PRODUCT_RESTORED`                       | `admin.product.restored`                       | `product`              |
| `products`        | `ADMIN_PRODUCT_UPDATED`                        | `admin.product.updated`                        | `product`              |
| `returns`         | `ADMIN_RETURN_APPROVED`                        | `admin.return.approved`                        | `return`               |
| `returns`         | `ADMIN_RETURN_CANCELED`                        | `admin.return.canceled`                        | `return`               |
| `returns`         | `ADMIN_RETURN_CLOSED`                          | `admin.return.closed`                          | `return`               |
| `returns`         | `ADMIN_RETURN_DECLINED`                        | `admin.return.declined`                        | `return`               |
| `returns`         | `ADMIN_RETURN_PROOF_RECORDED`                  | `admin.return.proof_recorded`                  | `return`               |
| `returns`         | `ADMIN_RETURN_RECEIVED`                        | `admin.return.received`                        | `return`               |
| `returns`         | `ADMIN_RETURN_VIEWED`                          | `admin.return.viewed`                          | `return`               |
| `returns`         | `RETURN_REQUESTED`                             | `return.requested`                             | `return`               |
| `tasks`           | `ADMIN_TASK_ASSIGNED`                          | `admin.task.assigned`                          | `task`                 |
| `tasks`           | `ADMIN_TASK_DELETED`                           | `admin.task.deleted`                           | `task`                 |
| `tasks`           | `ADMIN_TASK_MARKED_SPAM`                       | `admin.task.marked_spam`                       | —                      |
| `tasks`           | `ADMIN_TASK_NOTED`                             | `admin.task.noted`                             | `task`                 |
| `tasks`           | `ADMIN_TASK_REOPENED`                          | `admin.task.reopened`                          | —                      |
| `tasks`           | `ADMIN_TASK_RESOLVED`                          | `admin.task.resolved`                          | —                      |
| `tasks`           | `ADMIN_TASK_UNASSIGNED`                        | `admin.task.unassigned`                        | `task`                 |
| `tasks`           | `ADMIN_TASK_VIEWED`                            | `admin.task.viewed`                            | `task`                 |
| `tasks`           | `SYSTEM_TASK_CLEARED`                          | `system.task.cleared`                          | `task`                 |
| `tasks`           | `SYSTEM_TASK_OPENED`                           | `system.task.opened`                           | `task`                 |
| `tax-rules`       | `ADMIN_COUNTRY_SETTING_CREATED`                | `admin.country_setting.created`                | `country_setting`      |
| `tax-rules`       | `ADMIN_COUNTRY_SETTING_VIEWED`                 | `admin.country_setting.viewed`                 | —                      |
| `tax-rules`       | `ADMIN_EXEMPTION_REASON_CREATED`               | `admin.exemption_reason.created`               | `exemption_reason`     |
| `tax-rules`       | `ADMIN_EXEMPTION_REASON_VIEWED`                | `admin.exemption_reason.viewed`                | —                      |
| `tax-rules`       | `ADMIN_TAX_RATE_CREATED`                       | `admin.tax_rate.created`                       | `tax_rate`             |
| `tax-rules`       | `ADMIN_TAX_RATE_VIEWED`                        | `admin.tax_rate.viewed`                        | —                      |
| `users`           | `ADMIN_USER_BANNED`                            | `admin.user.banned`                            | `user`                 |
| `users`           | `ADMIN_USER_CREATED`                           | `admin.user.created`                           | `user`                 |
| `users`           | `ADMIN_USER_ERASED`                            | `admin.user.erased`                            | `user`                 |
| `users`           | `ADMIN_USER_RESTORED`                          | `admin.user.restored`                          | `user`                 |
| `users`           | `ADMIN_USER_SOFT_DELETED`                      | `admin.user.soft_deleted`                      | `user`                 |
| `users`           | `ADMIN_USER_UNBANNED`                          | `admin.user.unbanned`                          | `user`                 |
| `users`           | `ADMIN_USER_UPDATED`                           | `admin.user.updated`                           | `user`                 |
| `users`           | `ADMIN_USER_VIEWED`                            | `admin.user.viewed`                            | `user`                 |
| `users`           | `SYSTEM_USER_DELETION_LOCK_RESTORED`           | `system.user.deletion_lock_restored`           | `user`                 |
| `users`           | `SYSTEM_USER_ERASED`                           | `system.user.erased`                           | `user`                 |
| `users`           | `SYSTEM_USER_SOFT_DELETED`                     | `system.user.soft_deleted`                     | `user`                 |
| `webhooks`        | `ADMIN_WEBHOOK_DELIVERY_REPLAYED`              | `admin.webhook_delivery.replayed`              | `webhook_delivery`     |
| `webhooks`        | `ADMIN_WEBHOOK_SUBSCRIPTION_CREATED`           | `admin.webhook_subscription.created`           | `webhook_subscription` |
| `webhooks`        | `ADMIN_WEBHOOK_SUBSCRIPTION_DELETED`           | `admin.webhook_subscription.deleted`           | `webhook_subscription` |
| `webhooks`        | `ADMIN_WEBHOOK_SUBSCRIPTION_DISABLED`          | `admin.webhook_subscription.disabled`          | `webhook_subscription` |
| `webhooks`        | `ADMIN_WEBHOOK_SUBSCRIPTION_ENABLED`           | `admin.webhook_subscription.enabled`           | `webhook_subscription` |
| `webhooks`        | `ADMIN_WEBHOOK_SUBSCRIPTION_SECRET_REMOVED`    | `admin.webhook_subscription.secret_removed`    | `webhook_subscription` |
| `webhooks`        | `ADMIN_WEBHOOK_SUBSCRIPTION_SECRET_ROTATED`    | `admin.webhook_subscription.secret_rotated`    | `webhook_subscription` |
| `webhooks`        | `ADMIN_WEBHOOK_SUBSCRIPTION_UPDATED`           | `admin.webhook_subscription.updated`           | `webhook_subscription` |
| `webhooks`        | `SYSTEM_WEBHOOK_SUBSCRIPTION_AUTO_DISABLED`    | `system.webhook_subscription.auto_disabled`    | `webhook_subscription` |
| `zammad`          | `ZAMMAD_ERASURES_REPLAYED`                     | `zammad.erasures.replayed`                     | —                      |

<!-- audit-actions:end -->

## The domain event bus, and what it is not

`src/kernel/events.ts` is an in-process bus, and it exists for exactly one job: letting two modules
whose relationship is genuinely mutual talk without importing each other. A module that revokes something has to tell the module that depends on it, while that module needs the first to
re-check a credential. As imports that is a cycle; as an event it is one module emitting and the other listening, and the dependency arrow points one way only.

It is not a signal in the table above. Nothing reads it, nothing stores it, and it never leaves the
process — it is a call graph device, and the price it pays is the call graph itself: "find all
references" no longer reaches the handler.

**These are not public AsyncAPI channels.** Each event's contract — when it fires, what the payload
means, and what a listener may assume — is its channel in the emitting module's
`asyncapi.domain-events.yaml`: a backend-only section that never reaches `asyncapi.public.yaml`
([how](../build/asyncapi-workflow.md#domain-events)). The generated `DomainEventMap` types the bus from
it, and the [outbox](./outbox.md) validates a stored payload against it before any handler runs. That
is what a test asserting an event's effect is graded against.

### The three properties that matter

- **Handlers run sequentially and awaited.** An emitter that depends on the effect having happened
  gets it: `emitDomainEvent` resolves once every handler has settled. Fire-and-forget would turn
  an ordering guarantee into a race. (An event on the [outbox](./outbox.md), like `user.erased`,
  is emitted by the relay after the write commits, so its emitter's response does not wait for it.)
- **A throwing handler is logged and skipped.** It stops neither the remaining handlers nor the
  emitter: a listener must not roll back an operation that was already authorised, and the emitting
  module cannot decide failure modes for code it has never heard of.
- **The payload map is generated, and each module owns its part.** A module declares its events in
  its own `asyncapi.domain-events.yaml`, so adding a domain edits no shared file; `DomainEventMap`
  is generated from all of them.

### Why it is not a substitute for the broker

Do not grow it into one. It has no durability, no retry and no replay, and a crash mid-dispatch
loses the event outright. An event that must not be lost goes through the
[transactional outbox](./outbox.md) instead, which delivers to the same subscribers. Emails already go through RabbitMQ, which is durable — putting a lossy
in-process hop in front of a durable queue is backwards. Cache invalidation wants the opposite of
async fan-out: it should happen immediately after the write, in the same process.

See
[AsyncAPI Workflow](../build/asyncapi-workflow.md#naming-convention) for why a channel is only
declared for something that actually travels on a wire.

### `resetDomainEvents` is a test seam with a real cost

It drops every subscription, and it ships to production so that suites registering modules per case
do not accumulate handlers. Nothing stops application code from calling it and silently
unsubscribing every module; dozens of suites depend on it, so it is load-bearing rather than removable.

The shape that would not need it is a bus **instance** owned by the registry — a fresh registry
means a fresh bus, and the reset becomes the constructor. The cost is that `onDomainEvent` and
`emitDomainEvent` stop being importable functions. Whoever makes that change is also deciding where
subscription lives (`AppModule.subscribe`), because those are the same question.

## Everything carries the same correlation ids

Whatever the signal, three fields let you line them up afterwards:

| Field                                          | Set by                                   | Joins                                           |
| ---------------------------------------------- | ---------------------------------------- | ----------------------------------------------- |
| `requestId` (`app.request.id` on the log line) | the request-id middleware                | every log line and audit entry from one request |
| `traceId` (`trace_id` on the log line)         | ambient OTel context, read by the tracer | logs and audit entries ↔ the Tempo trace        |
| `actorUserId` (`user.id` on the log line)      | the auth guard                           | one account's access lines and audit entries    |

This is what makes the split above workable: an audit entry that looks wrong and the application
log lines explaining it are one `app.request.id` query apart.

## Read next

- [Winston & Audit Logs](../operate/winston.md)
- [Product Analytics](./analytics.md)
- [RabbitMQ](./rabbitmq.md)
