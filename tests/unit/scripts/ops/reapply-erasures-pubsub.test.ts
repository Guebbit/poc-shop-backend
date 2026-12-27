/**
 * @module
 * `scripts/ops/reapply-erasures.ts` through its real entry point: a replay that published a live
 * message must leave no connection open, or its process never ends. The pub/sub adapter is the real
 * one, over a stub Redis client. In the shop an erasure reaches the notifications inbox, which
 * publishes.
 */
import { setEnvironment } from '@tests/environment';

/** The stub client's `close`. */
const mockClose = jest.fn().mockResolvedValue(undefined);

jest.mock('redis', () => ({
    createClient: () => ({
        on: jest.fn(),
        connect: jest.fn().mockResolvedValue(undefined),
        publish: jest.fn().mockResolvedValue(1),
        close: mockClose,
        isReady: true
    })
}));
jest.mock('../../../../src/modules/account/services/erasure-ledger', () => ({
    reapplyErasures: () =>
        import('@infrastructure/adapters/pubsub').then(({ publishMessage }) => {
            publishMessage('any', 'message');
            // A failure, so the script skips its one-second wait for the audit row.
            throw new Error('the replay failed');
        })
}));
jest.mock('../../../../src/modules', () => ({
    enabledModules: [],
    enabledModuleDirectories: () => []
}));
jest.mock('@infrastructure/i18n', () => ({ bootI18n: jest.fn().mockResolvedValue(undefined) }));
jest.mock('@infrastructure/runtime/database', () => ({
    startJob: jest.fn().mockResolvedValue(undefined),
    stopDatabase: jest.fn().mockResolvedValue(undefined)
}));
jest.mock('@infrastructure/adapters/logger', () => ({
    logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() }
}));
// The environment gate and the development doubles are `run-script.test.ts`'s.
jest.mock('@app/config', () => ({ assertProcessConfig: jest.fn() }));
jest.mock('@app/development-doubles', () => ({
    loadDevelopmentDoubles: jest.fn().mockResolvedValue(undefined)
}));

/** The exit code and argv as found, put back after each case. */
const ORIGINAL_EXIT_CODE = process.exitCode;

/** The process arguments as found. */
const ORIGINAL_ARGV = process.argv;

beforeEach(() => {
    setEnvironment({ NODE_REDIS_URL: 'redis://localhost:6379' });
});

afterEach(() => {
    process.exitCode = ORIGINAL_EXIT_CODE;
    process.argv = ORIGINAL_ARGV;
    jest.clearAllMocks();
});

it('closes the pub/sub connection a replay opened', async () => {
    process.argv = [...ORIGINAL_ARGV.slice(0, 2), '--since', '2026-05-01T00:00:00Z'];

    await jest.isolateModulesAsync(async () => {
        await import('../../../../scripts/ops/reapply-erasures');
        for (let waited = 0; mockClose.mock.calls.length === 0; waited += 1) {
            if (waited > 200) throw new Error('the script never closed its pub/sub connection');
            await new Promise((resolve) => {
                setImmediate(resolve);
            });
        }
    });

    expect(mockClose).toHaveBeenCalledTimes(1);
});
