---
source: src/modules/payments/tests/integration/security-webhook.test.ts
source_sha256: a6629cfac899837c76187fc9bb8b37029bd562cb1f7559f71362c60c9efff150
context_sha256: ae0ef5a231d7ecbcd7382e580a174845e863a9f3882f0ecc9c2ee0bf1ff6f74b
generated_at: 2026-12-14T13:45:55.740168+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/security-webhook.test.ts

## Purpose
Integration test that drives the payment webhook's refusal paths over HTTP through the real app. It checks that a signature that fails verification is recorded as a security audit event, while a correctly signed body that can't be parsed is only logged and is not audited as a security event. Generic credential refusals are covered in `tests/integration/security-events.test.ts`.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `audited(spy)`: maps the `auditLogger.log` spy's calls to their third argument, which is the audit entry (`{ action, metadata? }`).
- `auditSpy`: a `jest.spyOn(auditLogger, 'log')` with a stubbed implementation. It is installed in `beforeEach` and restored in `afterEach`.
- `deliver(body, signature)`: POSTs `body` to `/payments/webhook/fake` as `application/json`, with the signature set in `WEBHOOK_SIGNATURE_HEADER`.
- Test cases in `describe('a refused payment webhook')`:
  - A forged signature (a signature computed over a different payload) returns 400. It audits `SECURITY_PAYMENT_WEBHOOK_INVALID_SIGNATURE` with metadata reason `'Signature does not match'`.
  - A header value of `'garbage'` also audits `SECURITY_PAYMENT_WEBHOOK_INVALID_SIGNATURE`.
  - A body of `'not json'` with a valid signature returns 400. The invalid-signature audit action is not emitted.

## Relationships
- `src/infrastructure/adapters/logger.ts`: `auditLogger` is spied on to capture the audit entries the webhook flow emits.
- `src/modules/payments/providers/index.ts`: supplies `signWebhookPayload` (used to build forged and valid signatures) and `WEBHOOK_SIGNATURE_HEADER`.
- `src/modules/payments/audit.ts`: supplies `paymentsAuditActions`, whose `SECURITY_PAYMENT_WEBHOOK_INVALID_SIGNATURE` is the action the tests assert on.
- `tests/support/http.ts`: `api()` issues the HTTP requests against the app.
- `tests/support/setup-test-db.ts`: `setupTestDb` provides the DB lifecycle for the tests.
- `src/modules/payments/providers/webhook-signature.ts` and `tests/support/api.ts` are graph neighbors, but this file doesn't import them directly.

## Notes
- The audit logger's `log` is mocked, so no audit output is written. The assertions only inspect the recorded call arguments.
- The unparseable-body test only asserts that the invalid-signature audit action is absent. It doesn't assert that anything is logged.
