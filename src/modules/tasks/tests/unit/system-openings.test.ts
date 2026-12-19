/**
 * @module
 * What `tasks` itself holds about an opening: `src/modules/tasks/domain/system.ts` and `clear`.
 * Pure: no mocks, no database. A module's own openers are tested beside the module that owns them.
 */

import { PERMISSION_SETS } from '@kernel/permissions';
import { TaskKind, TaskLinkType } from '@types';
import { clear, openKeyOf, type SystemOpening } from '../../domain';

/** The instant openings are judged at. */
const NOW = new Date('2030-05-01T10:00:00Z');

/** A sample opening of a kind `tasks` owns. */
const opening: SystemOpening = {
    kind: TaskKind.export_failed,
    routeSet: 'UserErasure',
    link: { type: TaskLinkType.user, id: 'u1' },
    subject: 's',
    message: 'm',
    dueAt: NOW
};

describe('an opening', () => {
    it('names a real kind and a declared route set, and its key is kind, type and id', () => {
        expect(Object.values(TaskKind)).toContain(opening.kind);
        expect(PERMISSION_SETS.map((set) => set.name)).toContain(opening.routeSet);
        expect(openKeyOf(opening.kind, opening.link)).toBe('export_failed:user:u1');
    });
});

describe('clear — the system closes what the situation no longer owes', () => {
    it('resolves as cleared, stamps closedAt and drops the dedup key', () => {
        expect(clear(NOW)).toEqual({
            set: { status: 'resolved', resolution: 'cleared', closedAt: NOW },
            unset: ['openKey']
        });
    });
});
