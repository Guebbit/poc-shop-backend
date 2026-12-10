/**
 * @module
 * `scripts/ops/run-job.ts` through its real entry point: what it closes when the job is done, and in
 * which order. The jobs themselves are the modules' own tests; here the job and every connection
 * are stubbed, so only the teardown is under test.
 */

import { stopPubSub } from '@infrastructure/adapters/pubsub';
import { stopQueue } from '@infrastructure/adapters/queue';

// Node's `parseArgs` reads the real process arguments, which the test sandbox cannot set: the job
// name the command line would carry is handed in here instead.
jest.mock('node:util', () => ({
    ...jest.requireActual<typeof import('node:util')>('node:util'),
    parseArgs: () => ({ positionals: ['test:job'] })
}));
jest.mock('../../../../src/modules', () => ({ enabledModules: [] }));
jest.mock('../../../../src/app/jobs', () => ({
    appJobs: [{ name: 'test:job', run: jest.fn().mockResolvedValue(undefined) }]
}));
jest.mock('../../../../scripts/ops/prepare-job', () => ({
    prepareJob: jest.fn().mockResolvedValue(undefined),
    runJobWork: jest.fn().mockResolvedValue(undefined)
}));
jest.mock('@infrastructure/runtime/database', () => ({
    startJob: jest.fn().mockResolvedValue(undefined),
    stopDatabase: jest.fn().mockResolvedValue(undefined)
}));
jest.mock('@infrastructure/adapters/queue', () => ({
    boundQueueRetries: jest.fn(),
    stopQueue: jest.fn()
}));
jest.mock('@infrastructure/adapters/pubsub', () => ({ stopPubSub: jest.fn() }));
// The outcome record is a database write: `run-script.test.ts` owns it.
jest.mock('@infrastructure/persistence/lease', () => ({
    recordJobOutcome: jest.fn().mockResolvedValue(undefined)
}));
// The environment gate and the development doubles are `run-script.test.ts`'s.
jest.mock('@app/config', () => ({ assertProcessConfig: jest.fn() }));
jest.mock('@app/development-doubles', () => ({
    loadDevelopmentDoubles: jest.fn().mockResolvedValue(undefined)
}));

/** The exit code as found, put back after each case. */
const ORIGINAL_EXIT_CODE = process.exitCode;

afterEach(() => {
    process.exitCode = ORIGINAL_EXIT_CODE;
    jest.clearAllMocks();
});

describe('scripts/ops/run-job.ts teardown', () => {
    it('stops pub/sub only after the queue has stopped, since a queued consumer may still publish', async () => {
        /** What happened, in order, across the two stubs under watch. */
        const calls: string[] = [];
        jest.mocked(stopQueue).mockImplementation(
            () =>
                new Promise<void>((resolve) => {
                    setTimeout(() => {
                        calls.push('queue stopped');
                        resolve();
                    }, 20);
                })
        );
        jest.mocked(stopPubSub).mockImplementation(() => {
            calls.push('pub/sub stopped');
            return Promise.resolve();
        });

        await jest.isolateModulesAsync(async () => {
            await import('../../../../scripts/ops/run-job');
            for (let waited = 0; calls.length < 2; waited += 1) {
                if (waited > 500) throw new Error('the script never reached its cleanup');
                await new Promise((resolve) => {
                    setTimeout(resolve, 5);
                });
            }
        });

        expect(calls).toEqual(['queue stopped', 'pub/sub stopped']);
    });
});
