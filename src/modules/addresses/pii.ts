/**
 * @module
 * Encrypts and decrypts one address-book entry's PII fields —
 * the shared postal-address fields, the ones GDPR calls out specifically. `./repository`
 * is the one caller of both directions: `encryptAddressItem` covers the two writes that place a
 * whole entry (`create`'s seed path, `addEntry`), and `decryptAddressItem` covers every reader
 * (`addresses/service.ts`'s wire mapping, `cart/services/checkout.ts`'s order snapshot). Neither
 * helper fits `updateEntry`, which encrypts only the fields a `PATCH` actually changed — that stays
 * inline, one `if` per field, in `./repository`.
 */

import { encryptPii, decryptPii } from '@infrastructure/security/pii-encryption';
import type { Types } from 'mongoose';
import { POSTAL_ADDRESS_FIELDS, type PostalAddressField } from '@domain-primitives/postal-address';
import type { AddressItem } from './model';

/** The PII fields every entry must have, in the order they are reported. */
export const REQUIRED_PII_FIELDS = [
    'fullName',
    'street',
    'city',
    'zip',
    'country'
] as const satisfies readonly Exclude<PostalAddressField, 'phone'>[];

/**
 * Entry keys that are not personal data. Anything else on `AddressItem` must be in the shared
 * postal-address list, or {@link ADDRESS_PII_FIELDS} stops compiling.
 */
type NonPiiItemKeys = '_id' | 'label' | 'default' | BuyerIdField | 'networkAddress';

/** The buyer's IDs an entry may carry beyond the postal fields; each one is encrypted too. */
export const BUYER_ID_FIELDS = ['taxCode', 'vatNumber'] as const;

/** One of {@link BUYER_ID_FIELDS}. */
type BuyerIdField = (typeof BUYER_ID_FIELDS)[number];

/** The field name binding the network address's value, which sits one level down. */
export const NETWORK_ADDRESS = 'networkAddress';

/**
 * Every PII field of an entry — the one list encrypt, decrypt, update and re-encrypt all walk, so a
 * new field cannot be stored in plaintext by missing one of them. `phone` alone is optional.
 * It is the shared list, narrowed at compile time to `AddressItem`'s own keys: a field added to the
 * entry and not to the primitive turns the type into `never`.
 */
export const ADDRESS_PII_FIELDS: [
    Exclude<keyof AddressItem, NonPiiItemKeys | PostalAddressField>
] extends [never]
    ? readonly PostalAddressField[]
    : never = POSTAL_ADDRESS_FIELDS;

/**
 * The PII fields shared by a stored entry and an incoming write — `AddressItem` and the
 * contract's `CreateAddressRequest` alike carry these under the same names.
 */
type AddressPiiFields = Pick<AddressItem, (typeof ADDRESS_PII_FIELDS)[number]> &
    Pick<AddressItem, BuyerIdField | 'networkAddress'>;

/** Every field the codec walks: the postal ones, then the buyer's IDs. */
export const ITEM_PII_FIELDS: readonly (keyof AddressPiiFields)[] = [
    ...ADDRESS_PII_FIELDS,
    ...BUYER_ID_FIELDS
];

/**
 * `item` with each PII field it holds passed through `transform` — a new object, the rest of the
 * entry untouched. An absent `phone` stays absent.
 */
const mapPiiFields = <T extends AddressPiiFields>(
    item: T,
    transform: (field: keyof AddressPiiFields | typeof NETWORK_ADDRESS, value: string) => string
): T => ({
    ...item,
    ...Object.fromEntries(
        ITEM_PII_FIELDS.flatMap((field) => {
            const value = item[field];
            return typeof value === 'string' ? [[field, transform(field, value)]] : [];
        })
    ),
    ...(item.networkAddress
        ? {
              networkAddress: {
                  kind: item.networkAddress.kind,
                  value: transform(NETWORK_ADDRESS, item.networkAddress.value)
              }
          }
        : {})
});

/**
 * The associated data binding one field of one entry: a ciphertext copied to another entry or
 * another field fails its auth tag.
 */
export const addressAad = (
    field: keyof AddressPiiFields | typeof NETWORK_ADDRESS,
    entryId: Types.ObjectId | string
): string => `addressbooks:items.${field}:${String(entryId)}`;

/**
 * One entry, its PII fields encrypted — a new object, everything else on `item` (label, default)
 * untouched, and `_id` set to `entryId`. Generic over `T` so it fits both a stored `AddressItem`
 * and an incoming `CreateAddressRequest`.
 *
 * @param entryId - the entry's own `_id`, assigned BEFORE encrypting because it is in the AAD
 */
export const encryptAddressItem = <T extends AddressPiiFields>(
    item: T,
    entryId: Types.ObjectId
): T & { _id: Types.ObjectId } => ({
    ...mapPiiFields(item, (field, value) => encryptPii(value, addressAad(field, entryId))),
    _id: entryId
});

/**
 * One field of one entry, encrypted — for `updateEntry`, which re-encrypts only what a `PATCH`
 * changed.
 */
export const encryptAddressField = (
    field: keyof AddressPiiFields | typeof NETWORK_ADDRESS,
    plaintext: string,
    entryId: Types.ObjectId | string
): string => encryptPii(plaintext, addressAad(field, entryId));

/**
 * One entry, its PII fields decrypted — a new object, the subdocument's other fields untouched.
 * The entry's `_id` supplies the AAD, so it must be the one the entry was encrypted under.
 */
export const decryptAddressItem = (item: AddressItem): AddressItem => {
    // A stored entry always has an `_id`: `{ _id: true }` in its schema.
    const id = item._id!;
    return mapPiiFields(item, (field, value) =>
        decryptPii(value, addressAad(field, id), `address ${field}`)
    );
};
