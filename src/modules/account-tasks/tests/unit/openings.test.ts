/**
 * @module
 * What a failed data export opens — `src/modules/account-tasks/domain/openings.ts`. Pure: no mocks,
 * no database.
 */

import { PERMISSION_SETS, permissionsOfRole } from '@kernel/permissions';
import { TaskKind, TaskLinkType, TaskReason } from '@types';
import { openKeyOf } from '@modules/tasks';
import { exportFailedOpening } from '../../domain';

/** The instant openings are judged at. */
const NOW = new Date('2030-05-01T10:00:00Z');

describe('exportFailedOpening', () => {
    const opening = exportFailedOpening({ userId: 'u1' }, NOW);

    it('is an export_failed review about the person, keyed by that person', () => {
        expect(opening).toMatchObject({
            kind: TaskKind.review,
            review: { reason: TaskReason.export_failed },
            links: [{ type: TaskLinkType.user, id: 'u1' }],
            subjectId: 'u1'
        });
        expect(openKeyOf(opening.review.reason, opening.links)).toBe(
            'review:export_failed:user:u1'
        );
    });

    it('falls due 72 hours after it opens', () => {
        expect(opening.dueAt.getTime() - NOW.getTime()).toBe(72 * 60 * 60 * 1000);
    });

    it('carries no text and no figure, so no address or name', () => {
        expect(opening.review).toEqual({ reason: TaskReason.export_failed });
        expect(opening).not.toHaveProperty('subject');
        expect(opening).not.toHaveProperty('message');
    });

    it('routes to a declared set, which an administrator holds', () => {
        expect(opening.routeSet).toBe('UserErasure');
        const set = PERMISSION_SETS.find((candidate) => candidate.name === opening.routeSet);
        const held = new Set(permissionsOfRole('admin'));

        expect(set?.rules.length).toBeGreaterThan(0);
        expect(set?.rules.every((rule) => held.has(rule))).toBe(true);
    });
});
