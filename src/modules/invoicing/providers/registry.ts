/**
 * @module
 * The e-invoicing provider registry, on its own so a double can register itself without loading
 * the module: this file imports nothing at runtime but the registry helper, where `./index` pulls
 * in the invoicing config chain.
 *
 * `pdf` is registered by `./index`. A national adapter adds its own file and one
 * `registerEInvoicingProvider` call; the `fake` provider is a test double and lives in
 * `scenarios/support/doubles/`.
 */

import { createSharedProviderRegistry } from '@infrastructure/runtime/provider-registry';
import type { EInvoicingProvider } from './index';

/**
 * Every implementation this process knows, shared across module instances (see
 * `createSharedProviderRegistry`) so a double registered at boot survives a module reset.
 */
export const einvoicingProviderRegistry =
    createSharedProviderRegistry<EInvoicingProvider>('einvoicing');

/**
 * Add (or, in a test, override) one implementation, under its own `name`: the value
 * `NODE_EINVOICING_PROVIDER` selects it by.
 *
 * @param provider - the implementation
 */
export const registerEInvoicingProvider = (provider: EInvoicingProvider): void =>
    einvoicingProviderRegistry.register(provider.name, provider);
