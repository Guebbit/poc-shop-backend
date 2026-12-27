// requires-module: personal-tokens, notes, users, locales, webhooks, audit-logs, inventory, orders, products, stats, tasks, tax-rules
/**
 * @module
 * What a personal token reaches, for each kind of owner: one token holding EVERY rule that owner
 * may put on one, sent to every mounted route that has an identity guard or a permission.
 *
 * - **Reached** (any answer but 401 and 403, as `authorization-contract.test.ts` judges) must equal a
 *   list written here by hand per owner, `METHOD /path`. A route that opens or closes for a token
 *   changes a list on purpose.
 * - **Closed** routes are named below by reason: session-only (account security, keys, tokens, and
 *   the shop's addresses, baskets, orders and money), a step-up rule (erase a user, assign or revoke
 *   a role, write a tax rule) and a platform rule. A route in neither list is a failure that asks
 *   for a decision.
 *
 * The Account group (`read:Account`, `write:Account`) is in every owner's reached list: the ten
 * routes of the person's own account, which every audience holds.
 *
 * @see docs/understand/security-m2m.md#a-personal-token-is-you
 */

import { setupTestDb } from '@tests/setup-test-db';
import { api, authenticateAsRole } from '@tests/http';
import { everyMountedRoute } from '@tests/contract-routes';
import { identityGuardIndex } from '@tests/routes';
import { callerAs } from '@tests/callers';
import { accessService, DEPLOYMENT_TENANT_SLUG } from '@modules/access';
import { userRepository } from '@modules/users/tests/factories';
import { PERMISSION_RULES } from '@kernel/permissions';
import { mayHoldOnCredential } from '@kernel/ability';
import { personalTokenFor, personalTokensModule } from '@modules/personal-tokens/tests/factories';

setupTestDb();
personalTokensModule.onRegistered?.();

beforeEach(async () => {
    await accessService.ensureTenant(DEPLOYMENT_TENANT_SLUG, 'Personal token sweep site');
});

/** Every note route: a token holding the four own-rows rules on `Note`. */
const NOTES = [
    'POST /notes/search',
    'GET /notes/',
    'POST /notes/',
    'PUT /notes/:id',
    'PATCH /notes/:id',
    'POST /notes/:id/publish',
    'POST /notes/:id/archive',
    'POST /notes/:id/unarchive',
    'DELETE /notes/:id',
    'PUT /notes/:id/cover'
];

/** Every locale and translation route: a token holding `create`, `update` and `delete` on `Locale` and `read`, `update` on `Translation`. */
const LOCALES = [
    'POST /locales/',
    'PUT /locales/:locale',
    'PATCH /locales/:locale',
    'POST /locales/:locale/activate',
    'POST /locales/:locale/deactivate',
    'DELETE /locales/:locale',
    'GET /locales/:locale/entries',
    'GET /locales/:locale/apps/:app/entries',
    'POST /locales/:locale/apps/:app/entries',
    'PUT /locales/:locale/apps/:app/entries',
    'PATCH /locales/:locale/apps/:app/entries',
    'GET /locales/:locale/apps/:app/entries/:entryId',
    'PUT /locales/:locale/apps/:app/entries/:entryId',
    'DELETE /locales/:locale/apps/:app/entries/:entryId',
    'GET /locales/translations/:entityType/:id',
    'PUT /locales/translations/:entityType/:id',
    'PATCH /locales/translations/:entityType/:id'
];

/** Every webhook route: a token holding `read`, `create`, `update` and `delete` on `WebhookSubscription`. */
const WEBHOOKS = [
    'GET /webhooks/subscriptions',
    'POST /webhooks/subscriptions',
    'GET /webhooks/subscriptions/:id',
    'PUT /webhooks/subscriptions/:id',
    'PATCH /webhooks/subscriptions/:id',
    'DELETE /webhooks/subscriptions/:id',
    'POST /webhooks/subscriptions/:id/enable',
    'POST /webhooks/subscriptions/:id/disable',
    'POST /webhooks/subscriptions/:id/secrets',
    'DELETE /webhooks/subscriptions/:id/secrets/:secretId',
    'GET /webhooks/deliveries',
    'GET /webhooks/deliveries/:id',
    'POST /webhooks/deliveries/:id/replay',
    'GET /webhooks/events'
];

/** The user routes `read:User` and `update:User` open: search, list, read one, replace and patch. */
const USERS_READ_UPDATE = [
    'POST /users/search',
    'GET /users/',
    'GET /users/:id',
    'PUT /users/:id',
    'PATCH /users/:id'
];

/** Every user route a token can hold the rule for: the above, plus `create:User` and `ban:User`. */
const USERS_NO_STEP_UP = [
    ...USERS_READ_UPDATE,
    'POST /users/',
    'POST /users/:id/activate',
    'POST /users/:id/deactivate'
];

/** The routes `read:Account` and `write:Account` open: the owner's own profile, sessions, export status, email doors and consultations. */
const ACCOUNT_GROUP = [
    'GET /account/',
    'PUT /account/',
    'PATCH /account/',
    'DELETE /account/email-change',
    'POST /account/email-change/resend',
    'GET /account/sessions',
    'GET /account/sessions/:sessionId',
    'POST /account/email-verification/resend',
    'GET /account/export',
    'GET /account/consultations'
];

/** What `read:StockLevel` opens: levels, preorders and the movement ledger. */
const STOCK_READ = [
    'GET /inventory/levels',
    'GET /inventory/preorders',
    'GET /inventory/levels/:productId',
    'GET /inventory/movements'
];

/** What writing stock opens: set a level, receive and adjust. */
const STOCK_WRITE = [
    'PATCH /inventory/levels/:productId',
    'POST /inventory/levels/:productId/receive',
    'POST /inventory/levels/:productId/adjust'
];

/** The expired-reservation sweep. */
const STOCK_SWEEP = ['POST /inventory/reservations/sweep'];

/** The purchase holds, read. */
const HOLDS_READ = ['GET /purchase-holds/'];

/** Placing and lifting a purchase hold. */
const HOLDS_WRITE = ['POST /purchase-holds/:userId/place', 'POST /purchase-holds/:userId/lift'];

/** Every catalogue write, and the tax options its form reads. */
const PRODUCTS = [
    'POST /products/',
    'GET /products/tax-options',
    'PUT /products/:id',
    'PATCH /products/:id',
    'DELETE /products/:id',
    'POST /products/:id/restore',
    'DELETE /products/:id/hard'
];

/** Every statistics read. */
const STATS = [
    'GET /stats/sales',
    'GET /stats/stamp-duty',
    'GET /stats/products',
    'GET /stats/products/:productId',
    'GET /stats/categories',
    'GET /stats/payments',
    'GET /stats/operations',
    'GET /stats/customers',
    'GET /stats/pipeline'
];

/** The to-do list, read. */
const TASKS_READ = ['GET /tasks/', 'GET /tasks/summary', 'GET /tasks/:id', 'POST /tasks/search'];

/** Every to-do write. */
const TASKS_WRITE = [
    'DELETE /tasks/:id',
    'POST /tasks/:id/resolve',
    'POST /tasks/:id/mark-spam',
    'POST /tasks/:id/reopen',
    'POST /tasks/:id/assign',
    'POST /tasks/:id/unassign',
    'POST /tasks/:id/notes'
];

/** The tax tables, read. */
const TAX_READ = [
    'GET /tax-rules/rates',
    'GET /tax-rules/exemption-reasons',
    'GET /tax-rules/country-settings'
];

/** What each kind of owner's token reaches, written out per owner and never read back from a run. */
const REACHED: Record<string, readonly string[]> = {
    // `read:Locale` is the one rule a stranger holds and no route asks for.
    unverified: [...ACCOUNT_GROUP],
    customer: [...ACCOUNT_GROUP],
    // A staff role counts only with an authenticator app armed: this manager has none, so holds the customer's rules and nothing more.
    'manager without an app': [...ACCOUNT_GROUP],
    manager: [
        ...ACCOUNT_GROUP,
        ...NOTES,
        ...LOCALES,
        ...WEBHOOKS,
        ...STOCK_READ,
        ...PRODUCTS,
        ...STATS,
        ...TASKS_READ
    ],
    support: [
        ...ACCOUNT_GROUP,
        ...NOTES,
        ...USERS_READ_UPDATE,
        ...HOLDS_READ,
        ...TASKS_READ,
        ...TASKS_WRITE
    ],
    editor: [...ACCOUNT_GROUP, ...NOTES, ...LOCALES, ...PRODUCTS],
    moderator: [...ACCOUNT_GROUP, ...NOTES, ...USERS_NO_STEP_UP, ...HOLDS_READ, ...HOLDS_WRITE],
    warehouse: [...ACCOUNT_GROUP, ...NOTES, ...STOCK_READ, ...STOCK_WRITE],
    admin: [
        ...ACCOUNT_GROUP,
        ...NOTES,
        ...LOCALES,
        ...WEBHOOKS,
        ...USERS_NO_STEP_UP,
        'GET /audit/',
        ...STOCK_READ,
        ...STOCK_WRITE,
        ...STOCK_SWEEP,
        ...HOLDS_READ,
        ...HOLDS_WRITE,
        ...PRODUCTS,
        ...STATS,
        ...TASKS_READ,
        ...TASKS_WRITE,
        ...TAX_READ
    ]
};

/** Routes a session reaches and a token never does: account security, keys, tokens, and every `isAuth` route of the shop (baskets, orders, money). */
const CLOSED_SESSION_ONLY = [
    'POST /account/email-change',
    'DELETE /account/',
    'POST /account/password',
    'GET /account/reauth',
    'POST /account/reauth',
    'POST /account/reauth/methods/:method/send',
    'DELETE /account/sessions',
    'POST /account/sessions/current/touch',
    'DELETE /account/sessions/:sessionId',
    'POST /account/export',
    'GET /account/export/file',
    'GET /account/2fa',
    'POST /account/2fa/disable',
    'POST /account/2fa/methods/:method/setup',
    'POST /account/2fa/methods/:method/send',
    'POST /account/2fa/methods/:method/confirm',
    'POST /account/2fa/methods/:method/remove',
    'POST /account/2fa/backup-codes',
    'GET /account/oauth/links',
    'POST /account/oauth/links/:provider',
    'DELETE /account/oauth/links/:provider',
    'GET /api-keys/',
    'GET /api-keys/:id',
    'POST /api-keys/',
    'DELETE /api-keys/:id',
    'GET /account/personal-tokens',
    'GET /account/personal-tokens/options',
    'GET /account/personal-tokens/:id',
    'POST /account/personal-tokens',
    'DELETE /account/personal-tokens/:id',
    'GET /personal-tokens/',
    'DELETE /personal-tokens/:id',
    'GET /account/addresses',
    'POST /account/addresses',
    'GET /account/addresses/:addressId',
    'PUT /account/addresses/:addressId',
    'PATCH /account/addresses/:addressId',
    'PUT /account/addresses/:addressId/default',
    'DELETE /account/addresses/:addressId',
    'GET /cart/summary',
    'POST /cart/checkout',
    'POST /cart/merge',
    'POST /cart/reorder',
    'GET /cart/',
    'POST /cart/items',
    'DELETE /cart/items',
    'PUT /cart/shipping-method',
    'PATCH /cart/items/:productId',
    'DELETE /cart/items/:productId',
    'POST /orders/search',
    'GET /orders/',
    'GET /orders/export',
    'POST /orders/',
    'GET /orders/:id',
    'PUT /orders/:id',
    'PATCH /orders/:id',
    'DELETE /orders/:id',
    'POST /orders/:id/restore',
    'DELETE /orders/:id/hard',
    'POST /orders/:id/cancel',
    'POST /orders/:id/override-status',
    'PUT /orders/:id/shipping-address',
    'PUT /orders/:id/billing-address',
    'GET /orders/:id/timeline',
    'POST /orders/:id/timeline/notes',
    'DELETE /orders/:id/timeline/notes/:eventId',
    'POST /orders/:id/process',
    'GET /orders/:id/fulfillment-orders',
    'GET /orders/:id/shipments',
    'GET /orders/:id/invoice',
    'POST /orders/:id/invoice/line-category',
    'GET /orders/:id/credit-notes',
    'GET /orders/:id/credit-notes/:creditNoteId',
    'GET /orders/:id/debit-notes',
    'GET /orders/:id/debit-notes/:debitNoteId',
    'POST /orders/:id/credit-notes',
    'POST /orders/:id/credit-notes/:creditNoteId/reverse',
    'GET /orders/:id/documents',
    'GET /orders/:id/documents/:documentId',
    'POST /orders/:id/documents/:documentId/send',
    'GET /orders/:id/payments',
    'POST /orders/:id/payments',
    'GET /delivery/fulfillment-orders',
    'GET /delivery/fulfillment-orders/summary',
    'GET /delivery/fulfillment-orders/release-date-impact',
    'GET /delivery/fulfillment-orders/restock-date-impact',
    'GET /delivery/fulfillment-orders/:id',
    'POST /delivery/fulfillment-orders/:id/shipments',
    'POST /delivery/fulfillment-orders/:id/fulfill',
    'POST /delivery/fulfillment-orders/:id/hold',
    'POST /delivery/fulfillment-orders/:id/release',
    'GET /delivery/shipments/:id',
    'PATCH /delivery/shipments/:id',
    'POST /delivery/shipments/:id/deliver',
    'POST /delivery/shipments/:id/mark-lost',
    'GET /invoicing/settings',
    'POST /invoicing/settings',
    'GET /notifications/',
    'POST /notifications/read-all',
    'DELETE /notifications/',
    'GET /notifications/:id',
    'DELETE /notifications/:id',
    'GET /payments/',
    'POST /payments/search',
    'GET /payments/refunds',
    'GET /payments/attention',
    'GET /payments/attention/counts',
    'POST /payments/',
    'POST /payments/:id/refunds',
    'POST /payments/:id/refunds/sync',
    'GET /payments/:id',
    'GET /payments/:id/refunds/:refundId',
    'POST /payments/:id/refunds/:refundId/settle',
    'POST /payments/:id/refunds/:refundId/cancel',
    'POST /payments/:id/reconcile',
    'POST /payments/:id/confirm',
    'POST /payments/:id/sync',
    'GET /returns/',
    'POST /returns/',
    'GET /returns/options',
    'GET /returns/:id',
    'POST /returns/:id/approve',
    'POST /returns/:id/decline',
    'POST /returns/:id/receive',
    'POST /returns/:id/proof-of-sending',
    'POST /returns/:id/close',
    'POST /returns/:id/cancel',
    'GET /shop-tasks/summary',
    'GET /stock-alerts/',
    'POST /stock-alerts/',
    'DELETE /stock-alerts/:productId',
    'GET /wishlist/',
    'POST /wishlist/items',
    'POST /wishlist/items/:productId/move-to-cart',
    'DELETE /wishlist/items/:productId'
];

/** Routes whose rule carries a step-up tier, which a token can never hold: erasing a user, the role door and writing tax rules. */
const CLOSED_STEP_UP = [
    'DELETE /users/:id',
    'POST /users/:id/restore',
    'DELETE /users/:id/hard',
    'POST /users/:id/assign-role',
    'POST /users/:id/revoke-role',
    'POST /tax-rules/rates',
    'POST /tax-rules/exemption-reasons',
    'POST /tax-rules/country-settings'
];

/** Routes whose rule is a platform rule, which a token never holds. */
const CLOSED_PLATFORM = [
    'GET /observability/health',
    'GET /observability/metrics/overview',
    'GET /observability/audit'
];

/** Every route a token could be sent to: one with an identity guard or a permission. */
const routes = everyMountedRoute().filter(
    (route) => identityGuardIndex(route.guards) >= 0 || route.permissions.length > 0
);

/** A route as the lists spell it. */
const keyOf = ({ method, path }: { method: string; path: string }): string => `${method} ${path}`;

/** A well-formed id no record has, so a route is reached without a real resource. */
const fillParams = (path: string): string =>
    path.replaceAll(/:[^/]+/g, () => '000000000000000000000000');

/** The owners swept: both audiences and every tenant role, plus a manager whose app is gone. */
const OWNERS = Object.keys(REACHED);

describe('the lists name every route', () => {
    const named = [
        ...Object.values(REACHED).flat(),
        ...CLOSED_SESSION_ONLY,
        ...CLOSED_STEP_UP,
        ...CLOSED_PLATFORM
    ];

    it('sweeps the whole route table, not an empty one', () => {
        expect(routes.length).toBeGreaterThan(90);
    });

    it('leaves no mounted route in neither a reached list nor a closed one', () => {
        expect(routes.map((route) => keyOf(route)).filter((key) => !named.includes(key))).toEqual(
            []
        );
    });

    it('names no route that is not mounted, and none both reached and closed', () => {
        const mounted = new Set(routes.map((route) => keyOf(route)));
        const reached = new Set(Object.values(REACHED).flat());
        const closed = [...CLOSED_SESSION_ONLY, ...CLOSED_STEP_UP, ...CLOSED_PLATFORM];

        expect(named.filter((key) => !mounted.has(key))).toEqual([]);
        expect(closed.filter((key) => reached.has(key))).toEqual([]);
    });
});

describe.each(OWNERS)('a personal token of a %s owner', (owner) => {
    it('reaches exactly the routes listed for it, and is refused on every other', async () => {
        const role = owner === 'manager without an app' ? 'manager' : owner;
        const { user } = await authenticateAsRole(role);
        // Every rule the owner may put on a token, asked of the same function `create` asks.
        const holdable = PERMISSION_RULES.map((rule) => rule.id).filter((id) =>
            mayHoldOnCredential(id, 'personal_token', callerAs(role))
        );
        const token = await personalTokenFor(user.id, holdable);
        if (owner === 'manager without an app')
            await userRepository.updateMany(
                { _id: user.id },
                { $unset: { authenticatorEnabledAt: 1 } }
            );

        // Alive first: a dead token is refused 401 everywhere and would pass for an empty list.
        const alive = await api().get('/notes/').set('Authorization', `Bearer ${token.secret}`);
        expect(alive.status).not.toBe(401);

        const reached: string[] = [];
        for (const route of routes) {
            const response = await api()
                [route.method.toLowerCase() as 'get'](fillParams(route.path))
                .set('Authorization', `Bearer ${token.secret}`);
            if (response.status !== 401 && response.status !== 403) reached.push(keyOf(route));
        }

        expect(holdable.length).toBeGreaterThan(0);
        expect(reached.toSorted()).toEqual([...REACHED[owner]].toSorted());
    });
});
