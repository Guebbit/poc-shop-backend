---
source: src/modules/zammad/openapi.yaml
source_sha256: fda398b18d6549a02dbfc5936f35eaa7a7bcd03a18fc831290cf6cb56f993712
context_sha256: b15d54dbc18a84b5d02c37d0d21f9f771dda799005831d228d3ab399512e6117
generated_at: 2026-12-14T15:08:33.844601+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/openapi.yaml

## Purpose
The OpenAPI 3.1 contract for the `zammad` module (version `0.1.0`). It serves no routes (`paths: {}`). It exists only to contribute the module's section of the account data export (`POST /account/export`). The bundler adds that section to `AccountExportResponse`, and removing the module removes the section.

## Key elements
- **`x-personal-data.zammad`**: the export section. It is required and always present. It is an object with these properties:
  - `pendingContacts` (required array): contact messages not yet sent to Zammad. It is empty when there are none.
  - `customerId` (integer): the Zammad customer the account is linked to. Absent if no ticket ever linked it.
  - `customers` (array): Zammad's own copy of the data, read live. Absent while Zammad is not switched on.
- **`ExportZammadPendingContact`**: a contact message not yet handed to Zammad. Required fields are `id`, `email`, `subject` and `message`. Optional fields are `name`, `category`, `reference` (the order or booking reference as typed) and `createdAt`.
- **`ExportZammadCustomer`**: a Zammad customer record with its `tickets`. It includes `id`, `email`, `firstname`, `lastname` and `createdAt`.
- **`ExportZammadTicket`**: a ticket with `id`, `number`, `title`, `state`, `createdAt` and its `articles`.
- **`ExportZammadArticle`**: one ticket message, internal notes included. Required fields are `id`, `internal` and `body`. Other fields are `type`, `sender`, `subject`, `contentType`, `createdAt`, `from`/`to`/`cc` and `attachments`.
- **`ExportZammadAttachment`**: a file the customer sent. Required fields are `filename`, `size` and `contentBase64`. `contentType` is optional.

## Relationships
The only graph neighbor is `src/modules/tasks/module.ts`. The spec content does not reference it, so no interaction is visible from this file.

## Notes
- `customers` covers every Zammad customer that is this person: the account's linked customer and any customer holding the account's verified address.
- `from`, `to` and `cc` appear only on messages the customer wrote. Internal notes and staff replies carry no author, because a staff member's address is not this person's data.
- Attachments are included in full, base64-encoded, so exports can be large.
- `attachments` holds only files the customer sent.
