/**
 * @module
 * Jurisdiction: which permission set works a task. A contact message is always the same set; a
 * review carries the set its opener named (`SystemOpening.routeSet`), so this file holds no list
 * of reasons and a module that adds a reason adds its set with it. Admin holds every set by
 * construction, so there is no admin special case.
 */
import type { PermissionSetName } from '@api/permission-vocabulary';

/** The permission set that reads, and is routed, a visitor's contact message. */
export const CONTACT_ROUTE_SET: PermissionSetName = 'TaskDisplay';
