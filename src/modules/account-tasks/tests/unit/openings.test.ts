/**
 * @module
 * What a failed data export opens — `src/modules/account-tasks/domain/openings.ts`. Pure: no mocks,
 * no database.
 */

import { PERMISSION_SETS, permissionsOfRole } from '@kernel/permissions';
import { TaskKind, TaskLinkType } from '@types';
import { openKeyOf } from '@modules/tasks';
import { exportFailedOpening } from '../../domain';

/** The instant openings are judged at. */
const NOW = new Date('2030-05-01T10:00:00Z');

describe('exportFailedOpening', () => {
    const opening = exportFailedOpening({ userId: 'u1' }, NOW);

    it('is an export_failed to-do about the person, keyed by that person', () => {
        expect(opening).toMatchObject({
            kind: TaskKind.export_failed,
            link: { type: TaskLinkType.user, id: 'u1' },
            subjectId: 'u1'
        });
        expect(openKeyOf(opening.kind, opening.link)).toBe('export_failed:user:u1');
    });

    it('falls due 72 hours after it opens', () => {
        expect(opening.dueAt.getTime() - NOW.getTime()).toBe(72 * 60 * 60 * 1000);
    });

    it('carries ids only, never an address or a name', () => {
        expect(opening.message).not.toMatch(/@/);
    });

    it('routes to a declared set, which an administrator holds', () => {
        expect(opening.routeSet).toBe('UserErasure');
        const set = PERMISSION_SETS.find((candidate) => candidate.name === opening.routeSet);
        const held = new Set(permissionsOfRole('admin'));

        expect(set?.rules.length).toBeGreaterThan(0);
        expect(set?.rules.every((rule) => held.has(rule))).toBe(true);
    });
});
