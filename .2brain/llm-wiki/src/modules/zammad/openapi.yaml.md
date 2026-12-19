---
source: src/modules/zammad/openapi.yaml
source_sha256: fda398b18d6549a02dbfc5936f35eaa7a7bcd03a18fc831290cf6cb56f993712
context_sha256: 5722d624fa12066f6138181336b0ffaf357b3da08d6f4f3e6c32a8cca63b3d4c
generated_at: 2026-12-19T12:29:04.958697+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/openapi.yaml

## Purpose
Module contract for the Zammad (help desk) module. It serves no route (`paths: {}`). It contributes the `zammad` section of the account data export (`POST /account/export`), which the bundler adds to `AccountExportResponse`. Removing the module removes the section.

## Key elements
- **`x-personal-data.zammad`**: the export section. It is `required: true`, so it is always present. Its object schema has:
  - `pendingContacts` (required array of `ExportZammadPendingContact`): contact messages not yet sent to Zammad. The list is empty when there are none.
  - `customerId` (integer, optional): the Zammad customer the account is linked to. It is absent if no ticket ever linked the account.
  - `customers` (optional array of `ExportZammadCustomer`): every Zammad customer that is this person, read live. These are the linked customer plus any customer holding the account's verified address. It is absent while Zammad is not switched on.
- **`ExportZammadPendingContact`**: `id`, `email`, `subject` and `message` are required. `name`, `category`, `reference` (the order or booking reference as the visitor typed it) and `createdAt` are optional.
- **`ExportZammadCustomer`**: `id`, `email`, `firstname`, `lastname`, `createdAt`. `tickets` is required.
- **`ExportZammadTicket`**: `id`, `number`, `title`, `state`, `createdAt`. `articles` is required.
- **`ExportZammadArticle`**: one ticket message, internal notes included. `id`, `internal` and `body` are required. Other fields are `type`, `sender`, `subject`, `contentType`, `createdAt`, `from`, `to`, `cc` and `attachments`.
- **`ExportZammadAttachment`**: `filename`, `size` and `contentBase64` are required. `contentType` is optional.

## Relationships
The neighbor `src/modules/tasks/openapi.yaml` is not referenced by this file. Both are module contracts, so they presumably follow the same pattern. This file does not show how they interact.

## Notes
- Internal notes and staff replies carry no author. `from`, `to` and `cc` appear only on messages the customer wrote, because a staff member's address is not this person's data.
- Attachments are the files the customer sent. They are carried in full, base64-encoded, so exports can be large.
- All `$ref`s are local to this file, under `#/components/schemas`.
