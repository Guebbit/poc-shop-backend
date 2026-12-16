/**
 * @module
 * In any module: the schema of rules.yaml (the audit and analytics names, as data the PHP twin
 * copies) and what npm run regenerate writes from it.
 * Here: the audit names of a taxRule.
 *
 * @see docs/understand/shared-rules.md#_5-·-adding-a-rule
 */

import { z } from 'zod';
import {
    keyedListSchema,
    type GenerateSpec
} from '../../infrastructure/config/shared-rules/generate-spec';

/** Shape of rules.yaml. */
export const rulesSchema = z.strictObject({
    /** Dotted noun.verb strings, unique across modules. */
    audit: keyedListSchema(/^[a-z][\d_a-z]*(\.[a-z][\d_a-z]*){1,3}$/)
});

/** What rules.yaml generates: rules.generated.ts. */
export const rulesGenerate: GenerateSpec = {
    out: 'src/modules/tax-rules/rules.generated.ts',
    exports: [
        {
            exportName: 'taxRulesAuditActions',
            shape: 'keyed-list',
            field: 'audit',
            description: 'The audit action vocabulary this module owns.'
        }
    ]
};
