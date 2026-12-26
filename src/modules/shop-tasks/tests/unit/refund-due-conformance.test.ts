/**
 * @module
 * `cases/refund-due.cases.yaml`, run against this backend: when a refund to-do is due. The PHP twin
 * runs the same file.
 */

import { z } from 'zod';
import { describeCases, caseBase } from '@tests/cases';
import { MINUTE_MS } from '@domain-primitives/time';
import { refundAfterDisputeDueAt, refundDueAt } from '../../domain/openings';

/** One case: the clock, the window, the legal limit when there is one, and the due date expected. */
const refundDueCase = caseBase.extend({
    now: z.iso.datetime(),
    attentionMinutes: z.number().int().positive(),
    legalDueBy: z.iso.datetime().optional(),
    afterDispute: z.boolean(),
    dueAt: z.iso.datetime()
});

describeCases('shop-tasks/refund-due', refundDueCase, (one) => {
    const now = new Date(one.now);
    const attentionAt = new Date(now.getTime() + one.attentionMinutes * MINUTE_MS);
    const legalDueBy = one.legalDueBy ? new Date(one.legalDueBy) : undefined;

    const dueAt = one.afterDispute
        ? refundAfterDisputeDueAt(legalDueBy, attentionAt, now)
        : refundDueAt(legalDueBy, attentionAt);

    expect(dueAt).toEqual(new Date(one.dueAt));
});
