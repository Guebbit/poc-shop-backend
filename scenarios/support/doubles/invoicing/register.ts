/**
 * @module
 * The fake e-invoicing network's registration: a lazy stand-in in the invoicing registry, so
 * registering loads nothing and the invoicing module is read only when a document is rendered or sent.
 *
 * Its own folder, with `./fake`, because `invoicing` is a `tier:shop` module and the core
 * tiers carry no such folder — `../modules.generated.ts` is rebuilt from the folders that remain.
 */

import { registerEInvoicingProvider } from '@modules/invoicing/providers/registry';
import type { EInvoicingProvider } from '@modules/invoicing/providers';

/** Loads the real fake network on first use, so registering costs nothing. */
const loadFake = (): Promise<EInvoicingProvider> =>
    import('./fake').then((loaded) => loaded.fakeEInvoicingProvider);

/**
 * The fake network as the registry holds it: every call forwards to the real one, loaded lazily.
 * `sendsThroughSdi` is a constant of the double, so it needs no load.
 */
const lazyFakeEInvoicingProvider: EInvoicingProvider = {
    name: 'fake',
    sendsThroughSdi: true,
    render: (document) => loadFake().then((provider) => provider.render(document)),
    send: (document) => loadFake().then((provider) => provider.send(document)),
    status: (networkId) => loadFake().then((provider) => provider.status(networkId))
};

/** Puts the fake e-invoicing network into the invoicing registry, under `fake`. */
export const registerDouble = (): void => {
    registerEInvoicingProvider(lazyFakeEInvoicingProvider);
};
