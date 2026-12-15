---
source: tests/unit/scenarios/doubles-registry.test.ts
source_sha256: 816beb4660dc9652ed36fb7dc0c80be6b21ab0b4747710b0700cee6d38c4629c
context_sha256: 33298b07f51dc0d51aa40248826db6c25ed3253978646fb5401e8540cde2c3d5
generated_at: 2026-12-14T16:34:51.184691+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/doubles-registry.test.ts

## Purpose
Unit test for `registerDoubles` in `scenarios/support/doubles/register.ts`. It checks what `registerDoubles` does with the generated list of module doubles. The companion `scenario-registry.test.ts` only checks the text the generator writes. Here the generated list is replaced with a single fake double.

## Key elements
- `calls`: a string array recording the order of registrations (`'module doubles'`, `'mail <name>'`).
- `registerModuleDoubles`: a `jest.fn` standing in for the generated module-doubles function. By default it pushes `'module doubles'` onto `calls`.
- `loadDoubles()`: resets modules and clears `calls`. It mocks `@scenarios/support/doubles/modules.generated` and wraps `registerMailTransport` so each registration is recorded and then forwarded to the real implementation. It then dynamically imports `register`, `mail-transports` and `@tests/environment`, and returns `{ registerDoubles, mailTransports, setEnvironment }`.
- Test 1: `registerModuleDoubles` is called exactly once and comes first in `calls`. The `mail log` and `mail outbox` registrations also occur.
- Test 2: a module double registers a `fake-module` transport. With `NODE_MAIL_TRANSPORT=fake-module`, `resolveMailTransport()` returns that same transport object.

## Relationships
- `scenarios/support/doubles/register.ts`: the code under test. It is imported fresh through `loadDoubles()` after the mocks are installed.
- `src/infrastructure/adapters/mail-transports.ts`: partially mocked, keeping the real exports with only `registerMailTransport` wrapped. It supplies the `MailTransportAdapter` type and `resolveMailTransport`, which test 2 uses to check where the application resolves registrations.
- `tests/support/environment.ts`: imported as `@tests/environment` for `setEnvironment`, which sets `NODE_MAIL_TRANSPORT` in test 2.

## Notes
- The suite's own setup has already loaded the real `register.ts`. `jest.resetModules()` and `jest.doMock` are therefore needed so the modules reload against the replaced list.
- The registry, mail transport and environment modules are imported together in one `Promise.all`, after the mocks are installed. They therefore share the same fresh module instances, which is what lets `setEnvironment` affect `resolveMailTransport`.
