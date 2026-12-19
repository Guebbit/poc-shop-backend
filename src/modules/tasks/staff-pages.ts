/**
 * @module
 * The staff screen this module sends people to, from its `frontend-links.yaml`: one task.
 */

import { linkTemplate, ownLinkRows } from '@infrastructure/http/frontend-link';

/** The checked row: the module fails at boot if it is missing. */
export const STAFF_PAGES = ownLinkRows('staffPages', { task: linkTemplate });
