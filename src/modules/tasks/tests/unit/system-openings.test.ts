/**
 * @module
 * What `tasks` itself holds about an opening: `src/modules/tasks/domain/system.ts` and `clear`.
 * Pure: no mocks, no database. A module's own openers are tested beside the module that owns them.
 */

import { PERMISSION_SETS } from '@kernel/permissions';
import { TaskKind, TaskLinkType, TaskReason } from '@types';
import { clear, openKeyOf, type SystemOpening } from '../../domain';

/** The instant openings are judged at. */
const NOW = new Date('2030-05-01T10:00:00Z');

/** A sample opening of the reason `tasks` owns. */
const opening: SystemOpening = {
    kind: TaskKind.review,
    review: { reason: TaskReason.export_failed },
    routeSet: 'UserErasure',
    links: [{ type: TaskLinkType.user, id: 'u1' }],
    dueAt: NOW
};

describe('an opening', () => {
    it('names a declared reason and route set, and carries no text', () => {
        expect(Object.values(TaskReason)).toContain(opening.review.reason);
        expect(PERMISSION_SETS.map((set) => set.name)).toContain(opening.routeSet);
        expect(openKeyOf(opening.review.reason, opening.links)).toBe(
            'review:export_failed:user:u1'
        );
        expect(Object.keys(opening)).not.toContain('subject');
        expect(Object.keys(opening)).not.toContain('message');
    });
});

describe('clear — the system closes what the situation no longer owes', () => {
    it('resolves as cleared, stamps closedAt and drops the dedup key', () => {
        expect(clear(NOW)).toEqual({
            set: { status: 'resolved', resolution: 'cleared', closedAt: NOW },
            unset: ['openKey']
        });
    });

    it('stores the outcome when one is given', () => {
        expect(clear(NOW, { code: 'replaced' }).set).toMatchObject({
            outcome: { code: 'replaced' }
        });
    });
});
